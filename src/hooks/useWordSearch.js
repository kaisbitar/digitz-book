import { useTarteelStore } from "@/stores/TarteelStore"
import { useDataStore } from "@/stores/dataStore"
import { rootOf, rootOfTyped } from "@/utils/roots"
import { wordIndex } from "@/utils/typedSearch"
import { fullWord } from "@/utils/writtenForm"

// Strip vowels only. Keep the dagger alef so the word stays the Quran spelling.
export const plainWord = (word) =>
  String(word || "").replace(/[\u064B-\u0652]/g, "").trim()

// What to type for a root, so that the search finds this root: وقد, بني and بكم are also
// words of another one. Then one of its own words says it, the most frequent that does.
const leadsTo = (term, root) => rootOfTyped(term, wordIndex(useDataStore().getOneQuranFile).words) === root
export const termFor = (root, forms = []) =>
  leadsTo(root, root) ? root : forms.map(plainWord).find((form) => leadsTo(form, root)) || root

const bare = (word) => word.replace(/[\u064B-\u0652\u0670]/g, "")

// The search itself is the main search bar's: it fills the bar, runs the
// search and opens the Tarteel page.
export function useWordSearch() {
  const tarteelStore = useTarteelStore()
  const searchWord = (rawWord) => {
    const word = plainWord(fullWord(rawWord))
    if (!word) return
    // Without its vowels قَلَّ would find قُلْ: then its root says it better, and the form
    // that was clicked is opened among those of the root. Unless the root, typed alone,
    // would be read as another word: بكم.
    const root = rootOf(rawWord)
    const isClearer = root && root !== rootOf(word) && leadsTo(root, root)
    if (isClearer) tarteelStore.requestSearch(root, bare(rawWord))
    else tarteelStore.requestSearch(word)
  }
  return { searchWord }
}
