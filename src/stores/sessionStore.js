// Study sessions (issues #64 and #65). A session starts by itself with the first
// search, sura or question, and is over after 30 minutes without activity. It
// keeps its tabs, what was searched and opened, the conversation with the
// assistant and when the reader was active. It never keeps search results or
// Quran text: those come from the data again. Without a login it is not saved.
import { defineStore } from "pinia"
import { sessionStorageAdapter as storage } from "@/sessions/storage"
import { activeTime, complete, isOver, lastActive, putTab, tabKey } from "@/sessions/rules.mjs"
import { useAssistantStore } from "@/stores/assistantStore"
import { comma, locale, t } from "@/i18n"

const MAX_ITEMS = 200
// Reading alone is written down this often, so a crash loses little.
const SAVE_EVERY = 30 * 1000

// The conversation as this tab last read or saved it. Only a change made here is
// written, so a second tab does not overwrite the first with what it still shows.
let seenChat = "[]"
let starting = null
let savedAt = 0

// The newest first, each thing once.
const addNewest = (list, item, same) =>
  [item, ...list.filter((old) => !same(old, item))].slice(0, MAX_ITEMS)

const day = (time) => new Date(time).toLocaleDateString(locale === "en" ? "en-GB" : "ar")

// The reader's own title, or what the session was about.
export const sessionTitle = (session) => {
  if (session.title) return session.title
  const first = (list, name) => [...new Set(list.map(name).filter(Boolean).reverse())].slice(0, 3)
  const words = first(session.searches, (s) => s.word)
  if (words.length) return words.join(comma)
  const suras = first(session.opened, (o) => o.name && t("سورة {name}", { name: o.name }))
  if (suras.length) return suras.join(comma)
  const question = session.chat.find((m) => m.role === "user")?.content
  return question?.slice(0, 60) || t("جلسة {date}", { date: day(session.createdAt) })
}

export const useSessionStore = defineStore("sessions", {
  state: () => ({
    sessions: [],
    activeId: null,
    enabled: true,
    loaded: false,
    // The tab on screen in this window. Not saved: two windows can differ.
    currentTab: null,
    // The session that has just ended by itself, to offer going on with it.
    endedId: null,
    // Set when the browser would not save, for example when it is full.
    saveFailed: false,
  }),

  getters: {
    active: (state) => state.sessions.find((s) => s.id === state.activeId) || null,
    tabs() {
      return this.active?.tabs || []
    },
    newestFirst: (state) =>
      [...state.sessions].sort((a, b) => lastActive(b) - lastActive(a)),
  },

  actions: {
    async load() {
      await this.read()
      if (this.active && isOver(this.active)) await this.endIdle()
      if (this.active) this.showChat(this.active.chat)
      this.loaded = true
    },

    // Someone logged in or out. What was done before a login is kept with it.
    async changeOwner(email) {
      useAssistantStore().stop()
      await this.save()
      const guest = storage.getOwner() ? null : { sessions: this.sessions, active: this.activeId }
      this.loaded = false
      storage.setOwner(email)
      if (email && guest) {
        for (const session of guest.sessions) await this.write(JSON.parse(JSON.stringify(session)))
        if (guest.active) await storage.setActive(guest.active)
      }
      if (!guest?.active || !email) this.currentTab = null
      this.endedId = null
      this.showChat()
      await this.load()
    },

    async read() {
      this.sessions = (await storage.list()).map(complete)
      this.activeId = await storage.getActive()
      this.enabled = await storage.getEnabled()
    },

    // Puts a session's conversation on screen.
    showChat(chat = []) {
      seenChat = JSON.stringify(chat)
      useAssistantStore().load(chat)
    },

    // Another window changed the sessions.
    async refresh() {
      const before = this.activeId
      await this.read()
      const chat = JSON.stringify(this.active?.chat || [])
      const changed = before !== this.activeId || chat !== seenChat
      if (changed && !useAssistantStore().loading) this.showChat(this.active?.chat)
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
      savedAt = Date.now()
      await this.write(JSON.parse(JSON.stringify(session)))
    },

    // The reader did something. After a long pause the old session is over, and
    // what comes next belongs to a new one.
    async touch() {
      if (!this.active) return
      if (isOver(this.active)) return this.endIdle()
      this.active.spans.at(-1)[1] = Date.now()
      if (Date.now() - savedAt > SAVE_EVERY) await this.save()
    },

    async save() {
      if (this.active) await this.update(this.activeId, {})
    },

    async saveChat() {
      const chat = JSON.stringify(
        useAssistantStore().messages.filter((m) => m.content || m.error || m.stopped),
      )
      if (chat === seenChat || (chat === "[]" && !this.active)) return
      if (!(await this.ensure())) return
      seenChat = chat
      await this.update(this.activeId, { chat: JSON.parse(chat) })
    },

    async setActive(id) {
      this.activeId = id
      await storage.setActive(id)
    },

    // The open session, or a new one. Null when the reader turned sessions off.
    async ensure() {
      if (starting) return starting
      if (this.active && isOver(this.active)) await this.endIdle()
      if (this.active) return this.active
      if (!this.enabled) return null
      starting ??= this.start().finally(() => (starting = null))
      return starting
    },

    async start() {
      const now = Date.now()
      const session = complete({
        id: crypto.randomUUID?.() || `${now}-${Math.random().toString(36).slice(2)}`,
        title: "",
        createdAt: now,
        updatedAt: now,
      })
      this.sessions.push(session)
      await this.write(session)
      await this.setActive(session.id)
      return this.active
    },

    // Ends the session. It is saved and can be continued.
    async end() {
      if (!this.active) return
      useAssistantStore().stop()
      await this.saveChat()
      await this.save()
      await this.setActive(null)
      this.currentTab = null
      this.showChat()
    },

    async endIdle() {
      const id = this.activeId
      // Not end(): that would count the pause as time spent.
      await this.setActive(null)
      this.currentTab = null
      this.showChat()
      this.endedId = id
    },

    async open(id) {
      const session = this.sessions.find((s) => s.id === id)
      this.endedId = null
      // The session already open keeps its conversation, also while it answers.
      if (!session || id === this.activeId) return session || null
      const current = this.active
      await this.end()
      // Only a page was open while the reader decided to go on with the old one.
      const isStub =
        current && !current.title && !current.searches.length && !current.chat.length &&
        current.opened.length < 2 && activeTime(current) < 60 * 1000
      if (isStub) await this.remove(current.id)
      await this.setActive(id)
      const now = Date.now()
      await this.update(id, { spans: [...session.spans, [now, now]] })
      this.showChat(session.chat)
      return this.active
    },

    async rename(id, title) {
      await this.update(id, { title: title.trim() })
    },

    async remove(id) {
      if (this.activeId === id) {
        await this.setActive(null)
        this.currentTab = null
        this.showChat()
      }
      if (this.endedId === id) this.endedId = null
      this.sessions = this.sessions.filter((s) => s.id !== id)
      await storage.remove(id)
    },

    async removeAll() {
      await this.setActive(null)
      this.currentTab = null
      this.endedId = null
      this.sessions = []
      await storage.clear()
      this.showChat()
    },

    async setEnabled(enabled) {
      if (!enabled) await this.end()
      this.enabled = enabled
      await storage.setEnabled(enabled)
    },

    // `replaces`: a word that was only on the way to this one, while typing.
    async recordSearch(word, replaces = null) {
      if (!word || !(await this.ensure())) return
      const old = this.active.searches.find((s) => s.word === word)
      const searches = addNewest(
        this.active.searches.filter((s) => s.word !== replaces),
        { word, at: Date.now(), n: (old?.n || 0) + 1 },
        (a, b) => a.word === b.word,
      )
      const tabs = replaces
        ? this.tabs.filter((tab) => tab.key !== `search:${replaces}`)
        : this.tabs
      await this.update(this.activeId, { searches, tabs })
    },

    async recordOpened(item) {
      if (!(await this.ensure())) return
      const opened = addNewest(
        this.active.opened,
        { ...item, at: Date.now() },
        (a, b) => a.sura === b.sura && a.verse === b.verse,
      )
      await this.update(this.activeId, { opened })
    },

    // The tab on screen now, or null on a page that has none.
    async showTab(tab) {
      if (!tab) {
        this.currentTab = null
        return
      }
      if (!(await this.ensure())) return
      const tabs = putTab(this.tabs, tab)
      this.currentTab = tabKey(tab)
      await this.update(this.activeId, { tabs, lastTab: this.currentTab })
    },

    async closeTab(key) {
      if (!this.active) return
      if (this.currentTab === key) this.currentTab = null
      await this.update(this.activeId, { tabs: this.tabs.filter((tab) => tab.key !== key) })
    },
  },
})
