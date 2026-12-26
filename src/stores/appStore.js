import { defineStore } from "pinia"
import { useCounting } from "@/mixins/counting"

const { countVerseLetters } = useCounting()

// The whole Quran on the sura page. A verse in it is counted from the first of the
// Quran, not from the first of its sura.
export const WHOLE_QURAN = "000المصحف"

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
    // Where the reader last read: { sura, name, verse }. Not `target`, which a
    // search moves too.
    lastRead: null,
    suras: {},
    versesMobileView: false,
    activeSuraTab: "suraText",
    activeRoute: "search",
    chartFreqType: "words",
    wordMeanings: {},
    indexDrawer: false,
    showContextColors: true,
    showContextMarks: true,
    // The prophet or addressee being followed: { type, key }. Not saved.
    contextThread: null,
    // One sentence for the reader, shown for a moment. Not saved.
    notice: "",
    // What the reader was about to do before a login: "note". Not saved.
    opens: "",
    userPreferences: {
      theme: "light",
      fontSize: "medium",
    },
  }),
  persist: {
    key: "AppStore",
    storage: localStorage,
    // Not `pick`: it leaves out what is false, and a switch that was turned off came back on.
    omit: ["suras", "wordMeanings", "indexDrawer", "contextThread", "notice", "opens"],
  },
  getters: {
    getVersesMobileView: (state) => state.versesMobileView,
    getTarget: (state) => state.target,
    getLastRead: (state) => state.lastRead,
    isWholeQuran: (state) => state.target?.fileName === WHOLE_QURAN,
    getActiveSuraTab: (state) => state.activeSuraTab,
    getActiveRoute: (state) => state.activeRoute,
    getChartFreqType: (state) => state.chartFreqType,
    getWordMeaning: (state) => (word) => state.wordMeanings[word],
    getCurrentTheme: (state) => state.userPreferences.theme,
    getShowNumbers: (state) => !!state.userPreferences.showNumbers,
    // Which side panels of the word study are open: { words, tools }.
    getPanels: (state) => state.userPreferences.panels || {},
    getIndexDrawer: (state) => state.indexDrawer,
    getShowContextColors: (state) => state.showContextColors,
    getShowContextMarks: (state) => state.showContextMarks,
    getContextThread: (state) => state.contextThread,
  },
  actions: {
    setLastRead(place) {
      this.lastRead = place
    },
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
      if (target.fileName !== WHOLE_QURAN) {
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
          numberOfLetters: countVerseLetters(target.verseText),
          numberOfWords: target.verseText.split(" ").length,
          verseValue: target.verseValue,
        }
        return
      }
      this.target = {
        fileName: WHOLE_QURAN,
        suraNumber: "0",
        suraName: "المصحف",
        verseIndex: target.verseIndex || 1,
        verseNumberToQuran: target.verseIndex || 1,
        numberOfLetters: 324117,
        numberOfWords: 77432,
        verseText: target.verseText || "بسم الله الرحمن الرحيم",
        verseValue: 115,
        tarteel: target.tarteel ?? this.target?.tarteel ?? "",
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
    updatePreferences(preferences) {
      this.userPreferences = {
        ...this.userPreferences,
        ...preferences,
      }
    },
  },
})
