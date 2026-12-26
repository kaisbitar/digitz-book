// The reader's notes on words, one per word. They are kept in this browser, for
// each account apart, and shown only after login.
import { defineStore } from "pinia"
import { t } from "@/i18n"
import { useStore } from "@/stores/appStore"
import { useAuthStore } from "@/stores/authStore"

export const NOTES_KEY = "NotesStore"

export const useNotesStore = defineStore("notes", {
  state: () => ({
    // { email: [{ id, word, note, created_at, updated_at }] }
    byAccount: {},
    // Notes saved before accounts were kept apart.
    notes: [],
    // Just deleted, to be brought back. Not saved.
    removed: [],
    // The browser would not keep the last change. Not saved.
    saveFailed: false,
  }),

  persist: {
    key: NOTES_KEY,
    storage: localStorage,
    omit: ["removed", "saveFailed"],
  },

  getters: {
    mine: (state) => state.byAccount[useAuthStore().email] || [],
    getNoteByWord() {
      return (word) => this.mine.find((note) => note.word === word)
    },
  },

  actions: {
    // The first account to log in on this browser takes over the older notes. Those could
    // be several on one word: they are joined into one, so that none is lost later.
    adopt() {
      const { email } = useAuthStore()
      if (!email || !this.notes.length) return
      const joined = new Map(this.mine.map((note) => [note.word, note]))
      for (const note of this.notes) {
        const known = joined.get(note.word)
        joined.set(note.word, !known ? note : known.note === note.note ? known : { ...known, note: `${known.note}\n\n${note.note}` })
      }
      const before = this.notes
      this.notes = []
      this.byAccount[email] = [...joined.values()]
      if (!this.store(email)) this.notes = before
    },

    // Another tab of the browser may have written notes since: read them before writing.
    // Not over notes that the browser would not take: they exist only here.
    refresh() {
      if (this.saveFailed) return
      const { removed } = this
      this.$hydrate?.()
      this.removed = removed
    },

    // After reading, the plugin does not see a change in the same moment, so it is told to
    // write. A full storage refuses without a word: then the reader has to know.
    store(email) {
      this.$persist?.()
      const own = JSON.stringify(this.byAccount[email] || [])
      let stored = null
      try {
        stored = JSON.stringify(JSON.parse(localStorage.getItem(NOTES_KEY))?.byAccount?.[email] || [])
      } catch {
        // Not readable: not stored.
      }
      this.saveFailed = stored !== own
      if (this.saveFailed) useStore().notice = t("تعذّر الحفظ في هذا المتصفح. قد تكون مساحته ممتلئة.")
      return !this.saveFailed
    },

    // The one way to change the notes: read what is stored, change it, store it.
    write(change, email = useAuthStore().email) {
      if (!email) return false
      this.refresh()
      this.byAccount[email] = change(this.byAccount[email] || [])
      return this.store(email)
    },

    // `email`: whose note it is, when the login has ended while it was being written.
    save(word, text, email) {
      const now = new Date().toISOString()
      return this.write((mine) => {
        const old = mine.find((note) => note.word === word)
        if (old?.note === text) return mine
        const note = old
          ? { ...old, note: text, updated_at: now }
          : { id: `${Date.now()}`, word, note: text, created_at: now, updated_at: now }
        return [note, ...mine.filter((item) => item.word !== word)]
      }, email)
    },

    // Brings back what was just deleted, with its dates, to whom it belongs.
    restoreRemoved() {
      const { removed } = this
      this.removed = []
      for (const email of new Set(removed.map((note) => note.email))) {
        const own = removed.filter((note) => note.email === email).map(({ email: _, ...note }) => note)
        this.write((mine) => [...own.filter(({ word }) => !mine.some((note) => note.word === word)), ...mine], email)
      }
    },

    remove(word) {
      const { email } = useAuthStore()
      const gone = this.mine.filter((note) => note.word === word).map((note) => ({ ...note, email }))
      this.removed = [...this.removed.filter((note) => note.word !== word || note.email !== email), ...gone]
      this.write((mine) => mine.filter((item) => item.word !== word))
    },
  },
})
