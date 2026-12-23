// The reader's notes on words, one per word. They are kept in this browser, for
// each account apart, and shown only after login.
import { defineStore } from "pinia"
import { useAuthStore } from "@/stores/authStore"

export const useNotesStore = defineStore("notes", {
  state: () => ({
    // { email: [{ id, word, note, created_at, updated_at }] }
    byAccount: {},
    // Notes saved before accounts were kept apart.
    notes: [],
  }),

  persist: {
    key: "NotesStore",
    storage: localStorage,
  },

  getters: {
    mine: (state) => state.byAccount[useAuthStore().email] || [],
    getNoteByWord() {
      return (word) => this.mine.find((note) => note.word === word)
    },
  },

  actions: {
    // The first account to log in on this browser takes over the older notes.
    adopt() {
      const { email } = useAuthStore()
      if (!email || !this.notes.length) return
      const known = new Set(this.mine.map((note) => note.word))
      this.byAccount[email] = [...this.mine, ...this.notes.filter((n) => !known.has(n.word))]
      this.notes = []
    },

    save(word, text) {
      const { email } = useAuthStore()
      if (!email) return
      const now = new Date().toISOString()
      const old = this.getNoteByWord(word)
      const note = old
        ? { ...old, note: text, updated_at: now }
        : { id: `${Date.now()}`, word, note: text, created_at: now, updated_at: now }
      this.byAccount[email] = [note, ...this.mine.filter((item) => item.word !== word)]
    },

    remove(word) {
      const { email } = useAuthStore()
      if (email) this.byAccount[email] = this.mine.filter((note) => note.word !== word)
    },
  },
})
