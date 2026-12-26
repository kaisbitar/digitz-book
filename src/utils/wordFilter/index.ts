export * from './types'
import { VerseObject, FilterResult, Results, FilterOptions, Match } from './types'
import { generateStrictSearchRegex, generateWholeWordRegex } from './regexGenerators'
import { processVerse } from './processor'
import { groupResults, formatResults } from './results'
import { rootFinder, spellingsOf } from "@/utils/roots"
import { meantForms } from "@/utils/searchText"

const TASHKEEL_REGEX = /[\u064B-\u0652\u0670]/g

// What the user typed may be part of a word, so it matches anywhere in one. With
// a root, all words of that root belong, by the root list and not by their
// letters. A word that only has the same letters is kept apart ("other").
export function filterWords(
  searchTerm: string,
  oneQuranFile: VerseObject[],
  root?: string,
  options: FilterOptions = { removeTashkeel: true }
): FilterResult {
  const typed = generateStrictSearchRegex(searchTerm)
  // Letter variations count as the same word: typed "بامولهم" for "بأمولهم".
  const whole = generateWholeWordRegex(searchTerm)
  // والعصر for العصر, بقرة for البقرة, الزنى for الزنا: not the word, but the one meant.
  const meant = meantForms(searchTerm)
  const isNear = (rawWord: string) => meant.findIndex((pattern) => pattern.test(rawWord)) + 1
  const rootOf = root ? rootFinder() : null
  const spellings = root ? spellingsOf(root) : new Set()

  const findMatch = (rawWord: string): Match | null => {
    const plain = rawWord.replace(TASHKEEL_REGEX, "")
    const word = options?.removeTashkeel ? plain : rawWord
    // The raw word too: its vowels show where the copy lacks a hamza (شيء).
    const isExact = () => word === searchTerm || whole.test(word) || whole.test(rawWord)

    if (!rootOf) {
      if (!typed.test(rawWord)) return null
      return { word, group: isExact() ? 'exact' : 'other' }
    }
    if (rootOf(rawWord) === root) {
      return isExact() ? { word, group: 'exact' } : { word, group: 'root', near: isNear(rawWord) }
    }
    if (!typed.test(rawWord)) return null
    // Spelled like a word of the root: the vowels show that it is another one.
    return { word: spellings.has(plain) ? rawWord : word, group: 'other' }
  }

  // Each distinct word is judged once.
  const judged = new Map<string, Match | null>()
  const matchOf = (rawWord: string): Match | null => {
    let match = judged.get(rawWord)
    if (match === undefined) judged.set(rawWord, (match = findMatch(rawWord)))
    return match
  }

  const results: Results = {}
  for (const verseObj of oneQuranFile) processVerse(verseObj, matchOf, results)

  const formattedResults = formatResults(groupResults(results))

  return formattedResults
}

export function countDistinctWords(
  oneQuranFile: VerseObject[] | string[]
): number {
  const distinctWords = new Set<string>()

  oneQuranFile.forEach((item) => {
    const text = typeof item === "string" ? item : item.verseText
    const words = text.split(/\s+/)
    words.forEach((word) => {
      distinctWords.add(word)
    })
  })

  return distinctWords.size
} 