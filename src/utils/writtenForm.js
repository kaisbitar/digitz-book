// How the text itself writes a form of the results: شيء, الصلوٰة. The results are kept
// under the copy made for counting, which lacks some hamzas and long alefs (شي, الصلوة).
// Those are keys, not words to show.
import { useDataStore } from "@/stores/dataStore"

const bare = (word) => word.replace(/[\u064B-\u0652\u0670]/g, "")
const withoutVowels = (word) => word.replace(/[\u064B-\u0652]/g, "")

const known = new Map()
let source = null

// The word as it stands in its first verse, with its vowels: where two words have the
// same letters, only they tell them apart (الم, أَلَمْ).
export const withVowels = (item) => {
  const word = item?.word || ""
  const verse = item?.verses?.[0]
  const { allVersesWithTashkeel } = useDataStore()
  const full = verse && allVersesWithTashkeel?.[verse.verseNumberToQuran - 1]
  // A phrase stands as it was typed. Before the full text is here, the key must do.
  if (!full || /\s/.test(word)) return word
  if (source !== allVersesWithTashkeel) {
    known.clear()
    source = allVersesWithTashkeel
  }
  if (!known.has(word)) {
    const words = verse.verseText.split(/\s+/)
    const exact = words.indexOf(word)
    const at = exact >= 0 ? exact : words.findIndex((other) => bare(other) === bare(word))
    known.set(word, full.trim().split(/\s+/)[at] || word)
  }
  return known.get(word)
}

// A form that is listed with its vowels is told apart only by them: قُلْ, قُلِ.
export const writtenForm = (item) =>
  /[\u064B-\u0652]/.test(item?.word || "") && !/\s/.test(item.word) ? withVowels(item) : withoutVowels(withVowels(item))

// The same word in the full text, for a word of the counting copy, with its vowels or
// without: شَيْءٍ for شَيٍْ, شيء for شي. Read once for all words that differ.
let differing = null
let comparedWith = null
export const fullWord = (raw) => {
  const { allVersesWithTashkeel, getOneQuranFile } = useDataStore()
  if (!allVersesWithTashkeel?.length || !getOneQuranFile?.length) return raw
  if (comparedWith !== allVersesWithTashkeel) {
    comparedWith = allVersesWithTashkeel
    differing = new Map()
    const same = new Set()
    const bare = (word) => word.replace(/[\u064B-\u0652]/g, "")
    for (const { verseText, verseNumberToQuran } of getOneQuranFile) {
      const words = allVersesWithTashkeel[verseNumberToQuran - 1].trim().split(/\s+/)
      verseText.split(/\s+/).forEach((word, at) => {
        const full = words[at]
        if (!full || full === word) return same.add(bare(word))
        if (!differing.has(word)) differing.set(word, full)
        if (bare(full) === bare(word)) same.add(bare(word))
        else if (!differing.has(bare(word))) differing.set(bare(word), bare(full))
      })
    }
    // Some of these letters are a word of their own elsewhere.
    for (const word of same) differing.delete(word)
  }
  return differing.get(raw) || raw
}
