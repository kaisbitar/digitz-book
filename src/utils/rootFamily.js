// Roots by their first two letters (ع م: عمل، عمر، عمد…). The third letter is
// put aside, so words that share a sound meet. It is a way of listening to the
// words, not a claim that they share one meaning.
import { useDataStore } from "@/stores/dataStore"
import { kindOf, rootFinder } from "@/utils/roots"
import { shownText } from "@/utils/verseText"

// For comparing only: a hamza is one letter, whatever carries it.
const plain = (root) => String(root || "").replace(/[أإآؤئ]/g, "ء")

// The two letters a root goes back to, or null. Longer roots, names and
// particles have none.
export const pairOf = (root) =>
  plain(root).length === 3 && !kindOf(root) ? plain(root).slice(0, 2) : null

// root -> { count, verses, forms }, from one walk through the Quran.
let index = null
let indexed = null
export const rootIndex = () => {
  const { oneQuranFile, allWordsRoots, allVersesWithTashkeel } = useDataStore()
  // Again when the full text arrives, a little after the rest.
  if (index && indexed === allVersesWithTashkeel) return index
  if (!oneQuranFile.length || !allWordsRoots.length) return new Map()
  const rootOf = rootFinder()
  const found = new Map()
  for (const verse of oneQuranFile) {
    for (const word of shownText(verse).split(/\s+/)) {
      const root = rootOf(word)
      if (!root) continue
      if (!found.has(root)) found.set(root, { count: 0, verses: new Set(), forms: new Map() })
      const entry = found.get(root)
      entry.count++
      entry.verses.add(verse.verseNumberToQuran)
      entry.forms.set(word, (entry.forms.get(word) || 0) + 1)
    }
  }
  index = found
  indexed = allVersesWithTashkeel
  return index
}

// The roots that share the first two letters, the most frequent first.
export const familyOf = (root) => {
  const pair = pairOf(root)
  if (!pair) return []
  return [...rootIndex()]
    .filter(([other]) => pairOf(other) === pair)
    .map(([other, { count, verses, forms }]) => ({
      root: other,
      third: other.slice(-1),
      count,
      verses: verses.size,
      forms: [...forms].sort((a, b) => b[1] - a[1]).map(([word]) => word),
    }))
    .sort((a, b) => b.verses - a.verses)
}
