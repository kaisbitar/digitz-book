import { useDataStore } from "@/stores/dataStore"

// The verse as it is to be shown. `verseText` in the Quran model is a copy made
// for counting letters: it leaves out the hamza of شيء and moves some marks, so
// it must never be shown as the text. The full text stands in the same order.
export const shownText = (verse) =>
  useDataStore().allVersesWithTashkeel[verse.verseNumberToQuran - 1] || verse.verseText
