import { useTarteelStore } from "@/stores/TarteelStore"
import { useDataStore } from "@/stores/dataStore"
import { rootOf, rootOfTyped } from "@/utils/roots"
import { wordIndex } from "@/utils/typedSearch"

// Strip vowels only. Keep the dagger alef so the word stays the Quran spelling.
export const plainWord = (word) =>
  String(word || "").replace(/[\u064B-\u0652]/g, "").trim()

// Search results are keyed without any mark, the dagger alef included.
export const isSameWord = (item, word) =>
  item.group === "exact" || item.word === word.replace(/\u0670/g, "")

// The search itself is the main search bar's: it fills the bar, runs the
// search and opens the Tarteel page.
export function useWordSearch() {
  const tarteelStore = useTarteelStore()
  const searchWord = (rawWord) => {
    const word = plainWord(rawWord)
    if (!word) return
    // Without its vowels قَلَّ would find قُلْ: then its root says it better.
    // Unless the root, typed alone, would be read as another word: بكم.
    const root = rootOf(rawWord)
    const { words } = wordIndex(useDataStore().getOneQuranFile)
    const isClearer = root && root !== rootOf(word) && rootOfTyped(root, words) === root
    tarteelStore.requestSearch(isClearer ? root : word)
  }
  return { searchWord }
}
