// Study sessions (issue #64). A session keeps what was searched and opened, the
// conversation with the assistant and where the reader stopped. It never keeps
// search results or Quran text: those come from the data again.
import { defineStore } from "pinia"
import { sessionStorageAdapter as storage } from "@/sessions/storage"
import { useAssistantStore } from "@/stores/assistantStore"
import { locale, t } from "@/i18n"

const MAX_ITEMS = 100

// The conversation as this tab last read or saved it. Only a change made here is
// written, so a second tab does not overwrite the first with what it still shows.
let seenChat = "[]"

const today = () => new Date().toLocaleDateString(locale === "en" ? "en-GB" : "ar")

// The newest first, each thing once.
const addNewest = (list, item, same) =>
  [item, ...list.filter((old) => !same(old, item))].slice(0, MAX_ITEMS)

export const useSessionStore = defineStore("sessions", {
  state: () => ({
    sessions: [],
    activeId: null,
    loaded: false,
    // Set when the browser would not save, for example when it is full.
    saveFailed: false,
  }),

  getters: {
    active: (state) => state.sessions.find((s) => s.id === state.activeId) || null,
    newestFirst: (state) => [...state.sessions].sort((a, b) => b.updatedAt - a.updatedAt),
  },

  actions: {
    async load() {
      this.sessions = await storage.list()
      this.activeId = await storage.getActive()
      this.loaded = true
      if (this.active) this.showChat(this.active.chat)
    },

    // Puts a session's conversation on screen.
    showChat(chat = []) {
      seenChat = JSON.stringify(chat)
      useAssistantStore().load(chat)
    },

    // Another tab changed the list.
    async refresh() {
      this.sessions = await storage.list()
      const chat = this.active && JSON.stringify(this.active.chat)
      if (chat && chat !== seenChat && !useAssistantStore().loading) this.showChat(this.active.chat)
    },

    async write(session) {
      try {
        await storage.save(session)
        this.saveFailed = false
      } catch (error) {
        console.error("Could not save the session:", error)
        this.saveFailed = true
      }
    },

    // Changes one session and saves it.
    async update(id, changes) {
      const session = this.sessions.find((s) => s.id === id)
      if (!session) return
      Object.assign(session, changes, { updatedAt: Date.now() })
      await this.write(JSON.parse(JSON.stringify(session)))
    },

    async saveChat() {
      if (!this.active) return
      const chat = JSON.stringify(
        useAssistantStore().messages.filter((m) => m.content || m.error || m.stopped),
      )
      if (chat === seenChat) return
      seenChat = chat
      await this.update(this.activeId, { chat: JSON.parse(chat) })
    },

    async setActive(id) {
      this.activeId = id
      await storage.setActive(id)
    },

    // The conversation on screen, if any, becomes part of the new session.
    async start(title) {
      if (this.active) await this.pause()
      const session = {
        id: crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        title: title.trim() || t("جلسة {date}", { date: today() }),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        searches: [],
        opened: [],
        chat: [],
        place: null,
      }
      this.sessions.push(session)
      await this.write(session)
      await this.setActive(session.id)
      seenChat = "[]"
      await this.saveChat()
    },

    // Stops recording. The session stays and can be reopened.
    async pause() {
      useAssistantStore().stop()
      await this.saveChat()
      await this.setActive(null)
      this.showChat()
    },

    async open(id) {
      const session = this.sessions.find((s) => s.id === id)
      // The session already open keeps its conversation, also while it answers.
      if (!session || id === this.activeId) return session || null
      useAssistantStore().stop()
      await this.saveChat()
      await this.setActive(id)
      this.showChat(session.chat)
      return session
    },

    async rename(id, title) {
      if (title.trim()) await this.update(id, { title: title.trim() })
    },

    async remove(id) {
      if (this.activeId === id) {
        await this.setActive(null)
        this.showChat()
      }
      this.sessions = this.sessions.filter((s) => s.id !== id)
      await storage.remove(id)
    },

    async recordSearch(word) {
      if (!this.active || !word) return
      const searches = addNewest(
        this.active.searches,
        { word, at: Date.now() },
        (a, b) => a.word === b.word,
      )
      await this.update(this.activeId, { searches })
    },

    async recordOpened(sura, verse) {
      if (!this.active || !sura) return
      const opened = addNewest(
        this.active.opened,
        { sura, verse, at: Date.now() },
        (a, b) => a.sura === b.sura && a.verse === b.verse,
      )
      await this.update(this.activeId, { opened })
    },

    async recordPlace(place) {
      if (!this.active) return
      await this.update(this.activeId, { place })
    },
  },
})
