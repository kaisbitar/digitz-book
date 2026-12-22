import { defineStore } from "pinia"
import { useAuthStore } from "@/stores/authStore"

export const useStore = defineStore("Quran", {
  state: () => ({
    target: {
      suraNumber: "001",
      suraName: "الفاتحة",
      fileName: "001الفاتحة",
      verseIndex: 1,
      verseNumberToQuran: 1,
      verseText: null,
      tarteel: null,
    },
    suras: {},
    versesMobileView: false,
    activeSuraTab: "numberOfVerses",
    activeRoute: "search",
    chartFreqType: "words",
    wordMeanings: {},
    indexDrawer: false,
    showContextColors: true,
    showContextMarks: true,
    // The prophet or addressee being followed: { type, key }. Not saved.
    contextThread: null,
    userPreferences: {
      theme: "light",
      fontSize: "medium",
    },
  }),
  persist: {
    key: "AppStore",
    storage: localStorage,
    pick: [
      "target",
      "versesMobileView",
      "activeSuraTab",
      "activeRoute",
      "chartFreqType",
      "showContextColors",
      "showContextMarks",
      "userPreferences",
    ],
  },
  getters: {
    getVersesMobileView: (state) => state.versesMobileView,
    getTarget: (state) => state.target,
    getActiveSuraTab: (state) => state.activeSuraTab,
    getActiveRoute: (state) => state.activeRoute,
    getChartFreqType: (state) => state.chartFreqType,
    getWordMeaning: (state) => (word) => state.wordMeanings[word],
    getCurrentTheme: (state) => state.userPreferences.theme,
    getIndexDrawer: (state) => state.indexDrawer,
    getShowContextColors: (state) => state.showContextColors,
    getShowContextMarks: (state) => state.showContextMarks,
    getContextThread: (state) => state.contextThread,
  },
  actions: {
    setVersesMobileView(state) {
      this.versesMobileView = state
    },
    setChartFreqType(chartFreqType) {
      this.chartFreqType = chartFreqType
    },
    setShowContextColors(show) {
      this.showContextColors = show
    },
    setShowContextMarks(show) {
      this.showContextMarks = show
    },
    setContextThread(thread) {
      this.contextThread = thread
    },
    setActiveSuraTab(activeTab) {
      this.activeSuraTab = activeTab
    },
    setActiveRoute(activeRoute) {
      this.activeRoute = activeRoute
    },
    setTarget(target) {
      if (target.fileName !== "000المصحف") {
        this.target = {
          tarteel:
            target.tarteel !== undefined
              ? target.tarteel
              : this.target?.tarteel || "",
          suraNumber: target.fileName.replace(/[ء-٩]/g, "").replace(/\s/g, ""),
          suraName: target.fileName.replace(/[0-9]/g, ""),
          fileName: target.fileName,
          verseIndex: target.verseIndex,
          verseNumberToQuran: target.verseNumberToQuran,
          verseText: target.verseText,
          numberOfLetters: target.verseText.replace(/ /g, "").length,
          numberOfWords: target.verseText.split(" ").length,
          verseValue: target.verseValue,
        }
        return
      }
      this.target = {
        fileName: "000المصحف",
        suraNumber: "0",
        suraName: "المصحف",
        verseIndex: 1,
        verseNumberToQuran: 1,
        numberOfLetters: 324117,
        numberOfWords: 77432,
        verseText: "بسم الله الرحمن الرحيم",
        verseValue: 115,
        tarteel: this.target?.tarteel || "",
      }
    },
    resetTarget() {
      this.target = { fileName: "001الفاتحة", verseIndex: null }
    },
    resetSuras() {
      this.suras = {}
    },

    setSuraDetails(suraDetails) {
      this.suras[this.target.fileName].suraDetails = suraDetails.suraDetails
    },
    setSuraChartData(suraChartData) {
      this.suras[this.target.fileName].suraChartData =
        suraChartData.suraChartData
    },
    setWordMeaning({ word, meaning }) {
      this.wordMeanings[word] = meaning
    },
    setIndexDrawer(value) {
      this.indexDrawer = value
    },
    // Applies a theme without writing it back to the account.
    setTheme(theme) {
      this.userPreferences = { ...this.userPreferences, theme }
    },
    async updatePreferences(preferences) {
      this.userPreferences = {
        ...this.userPreferences,
        ...preferences,
      }

      const authStore = useAuthStore()
      if (authStore.isAuthenticated) {
        try {
          await authStore.updateUserSettings({
            preferences: this.userPreferences,
          })
        } catch (error) {
          console.error("Failed to sync preferences with database:", error)
        }
      }
    },
  },
})
