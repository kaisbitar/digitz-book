// The searches of the reader: the words that were searched, the results of the latest
// ones, and which form of them is on screen. The address (?q= and ?form=) decides.
import { defineStore } from "pinia"
import { findForm, formKey } from "@/utils/chosenForm"

// Results are large (all verses of a word). Older searches keep only their word and
// run again when they are needed.
const WITH_RESULTS = 5
const MOST = 20

const textOf = (item) => (item?.inputText || "").trim()
// `marks`: searched with تشكيل, which tells more words apart. Another search, therefore.
const keyOf = (item) => (textOf(item) ? `${textOf(item)}${item.marks ? "|marks" : ""}` : "")
const kept = ({ id, inputText, marks, verseCount }) => ({ id, inputText, ...(marks && { marks }), verseCount })

export const useTarteelStore = defineStore("tarteel", {
  state: () => ({
    // A word to search, as if it was typed into the main bar: { word, form }.
    searchRequest: null,
    // A search that found nothing: { word, suggestions }.
    missing: null,
    // True while the search bar runs a requested search.
    searching: false,
    // Whether a search now running only brings an earlier one back.
    restoring: false,
    // [{ id, inputText, marks, results, wordRoot, near, verseCount }], the oldest first.
    storedTarteels: [],
    selectedTarteelId: null,
    // The form on screen: one of the results, or several of them as one; and the search
    // it belongs to.
    selectedRatl: null,
    shownFor: null,
    // The search being typed now.
    draftId: null,
    liveLetter: null,
  }),

  persist: {
    key: "tarteel",
    storage: localStorage,
    pick: ["storedTarteels", "selectedTarteelId"],
    // Only the words that were searched. Their verses would fill the storage of a
    // phone (1 MB for الله alone); the search runs again when they are needed.
    serializer: {
      serialize: ({ storedTarteels = [], ...rest }) =>
        JSON.stringify({
          ...rest,
          storedTarteels: storedTarteels.map(kept),
        }),
      deserialize: (text) => {
        const { storedTarteels = [], selectedTarteelId = null } = JSON.parse(text)
        return {
          storedTarteels: storedTarteels.map(kept),
          selectedTarteelId,
        }
      },
    },
  },

  getters: {
    getSelectedTarteelId: (state) => state.selectedTarteelId,
    getSelectedTarteel: (state) => state.storedTarteels.find((t) => t.id === state.selectedTarteelId),
    getStoredTarteels: (state) => state.storedTarteels,
    getSelectedRatl: (state) => state.selectedRatl,
  },

  actions: {
    // Asks the main search bar to search a word, as if it was typed there. `form`: which
    // of its forms to open.
    requestSearch(word, form = "") {
      this.searchRequest = { word, form }
    },
    // Shows an earlier search. Its results are used if they are still here;
    // otherwise the search bar sees the address and searches again.
    async showSearch(router, { word, view = "list", form = "", marks = false }) {
      this.selectSearch(word, form, marks)
      await router.push({ name: "tarteel", query: { view, q: word, ...(form && { form }), ...(marks && { marks: "1" }) } })
    },
    // Selects a stored search. False when its results are not here.
    selectSearch(word, form = "", marks = false) {
      this.draftId = null
      const stored = this.storedTarteels.find((item) => textOf(item) === word && !!item.marks === !!marks)
      if (!stored?.results?.length) return false
      this.selectedTarteelId = stored.id
      this.selectForm(form)
      return true
    },
    // Shows the form that the address names, or the one nearest to the typed word.
    selectForm(key = "") {
      const search = this.getSelectedTarteel
      const { item } = findForm(search?.results, key, { typed: textOf(search), root: search?.wordRoot })
      const { selectedRatl: shown } = this
      const isSame =
        this.shownFor === search?.id && formKey(item) === formKey(shown) && item?.verses.length === shown?.verses.length
      // The same choice again: its verses stay where they are.
      if (isSame) return
      this.selectedRatl = item
      this.shownFor = search?.id ?? null
    },

    // Live search: while the user types, one draft entry is updated in place.
    setLiveTarteel({ inputText, results, wordRoot = null, near = null, marks = false }) {
      const { item } = findForm(results, "", { typed: inputText.trim(), root: wordRoot })
      const values = { inputText, marks, results, wordRoot, near, verseCount: item?.verses.length || 0 }
      const draft = this.storedTarteels.find((t) => t.id === this.draftId)
      if (draft) Object.assign(draft, values)
      else {
        this.draftId = Date.now()
        this.storedTarteels.push({ id: this.draftId, ...values })
      }
      this.selectedTarteelId = this.draftId
      this.selectedRatl = item
      this.shownFor = this.draftId
    },

    // The draft becomes a normal history entry. One row per searched word.
    commitDraft() {
      const draft = this.storedTarteels.find((t) => t.id === this.draftId)
      const key = keyOf(draft)
      if (key) {
        this.storedTarteels = this.storedTarteels.filter((item) => item.id === draft.id || keyOf(item) !== key)
      }
      this.draftId = null
      this.trimStoredTarteels()
    },

    trimStoredTarteels() {
      // Newest first, one entry per search term.
      const newest = new Map()
      for (const item of [...this.storedTarteels].reverse()) {
        const key = keyOf(item)
        if (key && !newest.has(key)) newest.set(key, item)
      }
      this.storedTarteels = [...newest.values()]
        .slice(0, MOST)
        .map((item, at) => (at < WITH_RESULTS || item.id === this.selectedTarteelId ? item : { ...item, results: undefined }))
        .reverse()
      if (!this.getSelectedTarteel) this.selectedTarteelId = this.storedTarteels.at(-1)?.id ?? null
    },

    setLiveLetter(letter) {
      this.liveLetter = letter
    },

    discardDraft() {
      if (!this.draftId) return
      this.removeTarteelItem(this.draftId)
      this.draftId = null
    },

    forgetAll() {
      this.storedTarteels = []
      this.selectedTarteelId = null
      this.draftId = null
      this.selectedRatl = null
      this.shownFor = null
      this.missing = null
    },
    removeTarteelItem(id) {
      this.storedTarteels = this.storedTarteels.filter((item) => item.id !== id)
      if (this.selectedTarteelId !== id) return
      this.selectedTarteelId = this.storedTarteels.at(-1)?.id ?? null
      this.selectForm()
    },
  },
})
