import { defineStore } from "pinia"
import { ALL_FORMS, allForms } from "@/utils/allForms"

export const useTarteelStore = defineStore("tarteel", {
  state: () => ({
    searchRequest: null,
    // A search that found nothing: { word, suggestions }.
    missing: null,
    // True while the search bar runs a requested search.
    searching: false,
    // The form to select when an earlier search is shown again, and whether a
    // search now running only brings an earlier one back.
    wantedForm: null,
    restoring: false,
    storedTarteels: [],
    selectedTarteelId: null,
    tarteelHistory: [],
    selectedRatl: null,
    selectedRatlIndex: null,
    draftId: null,
    liveLetter: null,
  }),

  persist: {
    key: "tarteel",
    storage: localStorage,
    pick: [
      "storedTarteels",
      "selectedTarteelId",
      "selectedRatl",
      "tarteelHistory",
      "wantedForm",
    ],
    // Only the words that were searched. Their verses would fill the storage of a
    // phone (1 MB for الله alone); the search runs again when they are needed.
    serializer: {
      serialize: ({ storedTarteels = [], selectedRatl, wantedForm, ...rest }) =>
        JSON.stringify({
          ...rest,
          storedTarteels: storedTarteels.map(({ id, parentId, inputText, results, resultCount }) => ({
            id,
            parentId,
            inputText,
            resultCount: results?.length ?? resultCount ?? 0,
          })),
          wantedForm: selectedRatl?.word || wantedForm || null,
        }),
      deserialize: (text) => {
        const { storedTarteels = [], selectedTarteelId = null, tarteelHistory = [], wantedForm = null } =
          JSON.parse(text)
        return {
          storedTarteels: storedTarteels.map(({ results, ...item }) => ({
            ...item,
            resultCount: item.resultCount ?? results?.length ?? 0,
          })),
          selectedTarteelId,
          tarteelHistory,
          wantedForm,
        }
      },
    },
  },

  getters: {
    getSelectedTarteelId: (state) => state.selectedTarteelId,
    getSelectedTarteel: (state) =>
      state.storedTarteels.find((t) => t.id === state.selectedTarteelId),
    getTarteelHistory: (state) => state.tarteelHistory,
    getStoredTarteels: (state) => state.storedTarteels,
    getSelectedRatl: (state) => state.selectedRatl,
    getSelectedRatlIndex: (state) => state.selectedRatlIndex,
    getTarteelTree: (state) => {
      const buildTree = (parentId) => {
        return state.storedTarteels
          .filter((t) => t.parentId === parentId)
          .map((tarteel) => ({
            ...tarteel,
            children: buildTree(tarteel.id),
          }))
      }

      return buildTree(null)
    },
  },

  actions: {
    // Asks the main search bar to search a word, as if it was typed there.
    requestSearch(word) {
      this.searchRequest = { word }
    },
    // Shows an earlier search. Its results are used if they are still here;
    // otherwise the search bar sees the address and searches again.
    async showSearch(router, { word, view = "list", form = "" }) {
      this.wantedForm = form || null
      this.selectSearch(word)
      await router.push({ name: "tarteel", query: { view, q: word } })
    },
    // Selects a stored search. False when it is not stored.
    selectSearch(word) {
      this.draftId = null
      const stored = this.storedTarteels.find((item) => (item.inputText || "").trim() === word)
      if (!stored?.results?.length) return false
      this.selectedTarteelId = stored.id
      this.selectForm(stored.results)
      return true
    },
    // The form the reader was on, or the first one.
    selectForm(results, fallback = 0) {
      const all = this.wantedForm === ALL_FORMS && allForms(results)
      if (all) {
        this.wantedForm = null
        this.selectedRatl = all
        this.selectedRatlIndex = null
        return
      }
      const wanted = results.findIndex((item) => item.word === this.wantedForm)
      const index = wanted >= 0 ? wanted : Math.max(0, fallback)
      this.wantedForm = null
      this.selectedRatl = results[index] ?? null
      this.selectedRatlIndex = results.length ? index : null
    },
    setStoredTarteels(results) {
      if (this.storedTarteels.length === 0) {
        const rootTarteel = {
          id: Date.now(),
          parentId: null,
          inputText: results.inputText,
          results: results.results,
        }
        this.storedTarteels.push(rootTarteel)
        this.selectedTarteelId = rootTarteel.id
        return
      }

      const newTarteel = {
        id: Date.now(),
        parentId: this.getSelectedTarteel.id,
        inputText: results.inputText,
        results: results.results,
      }

      this.storedTarteels.push(newTarteel)
      this.selectedTarteelId = newTarteel.id
    },
    setSelectedTarteelId(id) {
      this.selectedTarteelId = id
    },

    // Live search: while the user types, one draft entry is updated in place.
    setLiveTarteel({ inputText, results, wordRoot = null, near = null }) {
      const draft = this.storedTarteels.find((t) => t.id === this.draftId)
      if (draft) {
        draft.inputText = inputText
        draft.results = results
        draft.wordRoot = wordRoot
        draft.near = near
      } else {
        const newDraft = {
          id: Date.now(),
          parentId: null,
          inputText,
          results,
          wordRoot,
          near,
        }
        this.storedTarteels.push(newDraft)
        this.draftId = newDraft.id
      }
      this.selectedTarteelId = this.draftId
      this.selectedRatl = results[0] ?? null
      this.selectedRatlIndex = results.length ? 0 : null
    },

    // The draft becomes a normal history entry. One row per searched word.
    commitDraft() {
      const draft = this.storedTarteels.find((t) => t.id === this.draftId)
      const key = (draft?.inputText || "").trim()
      if (draft && key) {
        this.storedTarteels = this.storedTarteels.filter(
          (item) => item.id === draft.id || (item.inputText || "").trim() !== key,
        )
      }
      this.draftId = null
      this.trimStoredTarteels()
    },

    // Keep storage small: keep only the newest searches so mobile browsers
    // do not hit the localStorage quota and lose everything.
    trimStoredTarteels(max = 5) {
      // Newest first, one entry per search term
      const seen = new Set()
      const unique = []
      for (const item of [...this.storedTarteels].reverse()) {
        const key = (item.inputText || "").trim()
        if (!key || seen.has(key)) continue
        seen.add(key)
        unique.push(item)
      }

      const kept = unique.slice(0, max)
      const removedIds = new Set(
        unique
          .slice(max)
          .map((item) => item.id)
          .concat(
            this.storedTarteels
              .filter((item) => !(item.inputText || "").trim())
              .map((item) => item.id),
          ),
      )
      this.storedTarteels = this.storedTarteels.filter(
        (item) => !removedIds.has(item.id),
      )

      if (removedIds.has(this.selectedTarteelId)) {
        this.selectedTarteelId = kept[0]?.id ?? null
      }
    },

    setLiveLetter(letter) {
      this.liveLetter = letter
    },

    discardDraft() {
      if (!this.draftId) return
      this.removeTarteelItem(this.draftId)
      this.draftId = null
      const selected = this.getSelectedTarteel
      this.selectedRatl = selected?.results?.[0] ?? null
      this.selectedRatlIndex = selected ? 0 : null
    },

    addToTarteelHistory(tarteelTerm) {
      if (!this.tarteelHistory.includes(tarteelTerm)) {
        this.tarteelHistory.unshift(tarteelTerm)
        this.tarteelHistory = this.tarteelHistory.slice(0, 10)
      }
    },
    clearTarteelHistory() {
      this.tarteelHistory = []
    },

    removeTarteelItem(id) {
      const index = this.storedTarteels.findIndex((t) => t.id === id)
      if (index !== -1) this.storedTarteels.splice(index, 1)
      if (this.selectedTarteelId === id)
        this.selectedTarteelId = this.storedTarteels[0]?.id || null
    },
    setSelectedRatl(ratl) {
      this.selectedRatl = ratl
    },
    setSelectedRatlIndex(index) {
      this.selectedRatlIndex = index
    },
    removeRatl(index) {
      this.storedTarteels[this.selectedTarteelId].results.splice(index, 1)
    },
  },
})
