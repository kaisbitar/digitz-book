import { defineStore } from "pinia"
import {
  fetchOneQuranFile,
  fetchtableQuranIndex,
  fetchAllVersesWithTashkeel,
  fetchAllWordsRoots,
} from "../api/api.js"
import { countLettersInQuran } from "@/utils/letterUtils"
import { countDistinctWords } from "@/utils/wordFilter"

let loading = null
let loadingFullText = null

export const useDataStore = defineStore("data", {
  state: () => ({
    oneQuranFile: [],
    QuranIndex: [],
    allVersesWithTashkeel: [],
    QuranLetterCounts: {},
    totalWordsCount: 0,
    dataVersion: null,
    allWordsRoots: [],
    // The text could not be loaded after all attempts.
    loadFailed: false,
    // A part of the app itself could not be loaded, also after a reload.
    pageFailed: false,
  }),
  // The full Quran text is several MB — persisting it blows the mobile
  // localStorage quota. It is static cacheable data, so just refetch it.
  persist: false,
  getters: {
    getOneQuranFile: (state) => state.oneQuranFile,
    getQuranIndex: (state) => state.QuranIndex,
    getAllVersesWithTashkeel: (state) => state.allVersesWithTashkeel,
    getQuranLetterCounts: (state) => state.QuranLetterCounts,
    getDataVersion: (state) => state.dataVersion,
  },
  actions: {
    setOneQuranFile(items) {
      this.oneQuranFile = items
    },
    setQuranIndex(items) {
      this.QuranIndex = items
    },
    setAllVersesWithTashkeel(items) {
      this.allVersesWithTashkeel = items
    },
    setDataVersion(version) {
      this.dataVersion = version
    },
    setQuranLetterCounts(items) {
      this.QuranLetterCounts = items
    },
    setAllWordsRoots(items) {
      this.allWordsRoots = items
    },
    // App.vue and a page can ask at the same moment: one download serves both.
    getQuranData() {
      loading ??= this.loadQuranData().finally(() => (loading = null))
      return loading
    },

    async loadQuranData() {
      if (
        this.oneQuranFile.length > 0 &&
        this.dataVersion === import.meta.env.VITE_QURAN_DATA_VERSION
      ) {
        // The full text can have failed alone.
        if (!this.allVersesWithTashkeel.length) this.fetchFullText(import.meta.env.VITE_APP_API_URL)
        return
      }

      this.loadFailed = false
      const appApi = import.meta.env.VITE_APP_API_URL

      // Mobile networks drop large requests often; retry with backoff
      // instead of leaving the app with no verse data.
      const RETRIES = 3
      for (let attempt = 1; attempt <= RETRIES; attempt++) {
        try {
          await this.fetchAll(appApi)
          this.setDataVersion(import.meta.env.VITE_QURAN_DATA_VERSION)
          return
        } catch (error) {
          console.error(
            `Error fetching Quran data (attempt ${attempt}/${RETRIES}):`,
            error,
          )
          if (attempt < RETRIES) {
            await new Promise((r) => setTimeout(r, attempt * 2000))
          }
        }
      }
      this.loadFailed = true
    },

    // All at once, but the verses are set last: pages start to work when they
    // arrive, and a search without the roots would count only the exact word.
    async fetchAll(appApi) {
      const [roots, index, verses] = await Promise.all([
        fetchAllWordsRoots(appApi),
        fetchtableQuranIndex(appApi),
        fetchOneQuranFile(appApi),
      ])
      this.setAllWordsRoots(roots)
      this.setQuranIndex(index)

      const versesForCounting = verses.map((verse) =>
        verse.verseText.replace(
          /[\u064B-\u0652\u0670\u0656-\u065F\u0610-\u061A\u06D6-\u06ED]/g,
          ""
        )
      )
      this.QuranLetterCounts = countLettersInQuran(versesForCounting.join(" "))
      this.totalWordsCount = countDistinctWords(versesForCounting)
      this.setOneQuranFile(verses)
      this.fetchFullText(appApi)
    },

    // The gates and the family of a root read this one. Nothing waits for it:
    // until it is here they show the other copy (`shownText`).
    fetchFullText(appApi) {
      loadingFullText ??= this.loadFullText(appApi).finally(() => (loadingFullText = null))
      return loadingFullText
    },

    async loadFullText(appApi) {
      for (const pause of [0, 3000, 10000]) {
        await new Promise((resolve) => setTimeout(resolve, pause))
        try {
          return this.setAllVersesWithTashkeel(await fetchAllVersesWithTashkeel(appApi))
        } catch (error) {
          console.error("Could not load the full text:", error)
        }
      }
    },
  },
})
