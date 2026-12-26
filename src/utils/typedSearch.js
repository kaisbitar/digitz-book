// The search itself, for what a reader types: one word, or several. Nothing here
// knows about the page. What was not found as typed is always said (`near`,
// `loose`), so the nearest result is never taken for the typed word.
import { filterWords } from "@/utils/wordFilter"
import {
  generatePhraseRegex,
  generatePrefixedWordRegex,
} from "@/utils/wordFilter/regexGenerators"
import { nearWords, spelledPlainly } from "@/utils/nearWords"
import { kindOf, rootOf, rootOfTyped } from "@/utils/roots"
import { endingOf, FRONT, nearestForm, withoutMarks } from "@/utils/searchText"

// Vowels only: the small alef stays, as in the Quran spelling.
export const withoutVowels = (word) => String(word || "").replace(/[\u064B-\u0652]/g, "")

let source = null
let index = null

// The words of the text: `vocal` with their vowels, `plain` without. Each with how
// often it stands there. Built once.
export const wordIndex = (verses) => {
  if (index && source === verses) return index
  const plain = new Map()
  const vocal = new Map()
  for (const { verseText } of verses || []) {
    for (const word of String(verseText || "").split(/\s+/)) {
      const bare = withoutVowels(word)
      if (!bare) continue
      plain.set(bare, (plain.get(bare) || 0) + 1)
      vocal.set(word, (vocal.get(word) || 0) + 1)
    }
  }
  source = verses
  index = { plain: [...plain], vocal: [...vocal], words: [...vocal.keys()] }
  return index
}

const sameLetters = (a, b) => spelledPlainly(a) === spelledPlainly(b)

const isTyped = (word, typed) => sameLetters(word, typed) && endingOf(word) === endingOf(typed)
// The results are listed without the small alef: الصلوة. In its verse the word has it,
// and only so is it the typed الصلاة.
const inVerse = ({ word, verses }) => {
  const bare = (text) => withoutVowels(text).replace(/\u0670/g, "")
  return withoutVowels(verses[0]?.verseText.split(/\s+/).find((other) => bare(other) === bare(word)) || word)
}

// The form that opens stands first in the list, and the typed word is told apart from
// what only counts as the same (رحمت for رحمة).
const openedFirst = (results, typed) => {
  for (const item of results) if (item.group === "exact") item.typed = isTyped(inVerse(item), typed)
  const at = nearestForm(results, typed)
  if (at <= 0 || results[at].group !== "exact") return results
  return [results[at], ...results.filter((_, i) => i !== at)]
}

const MOST_NEAR = 24

// One word: { results, root, near }. `near` is null when the word itself stands in
// the Quran; otherwise { typed, shown, words }: `shown` is the nearest word whose
// results these are, `words` are others the reader may have meant.
export const searchWord = (typed, verses, { withVowels = false } = {}) => {
  const { plain, words } = wordIndex(verses)
  const run = (word, ofRoot) => {
    const root = ofRoot ?? (word.length >= 2 ? rootOfTyped(word, words) : null)
    const term = withVowels ? withoutVowels(word) : word
    const { results } = filterWords(term, verses, root, { removeTashkeel: !withVowels })
    return { results: openedFirst(results, word), root }
  }

  const bareLetters = (word) => withoutMarks(word).replace(/\u0670/g, "")
  // ألم looks like the root of أليم, but stands in the text as أَلَمْ, under another root:
  // the word itself comes first.
  const runMeant = () => {
    const found = run(typed)
    const own = bareLetters(typed)
    const isOwn = ({ word }) => bareLetters(word) === own
    if (own.length < 2 || found.results.some((item) => item.group !== "other" && isOwn(item))) return found
    // The root stands more often than the word that only looks like it: يسر is meant.
    const ofRoot = found.results.filter(({ group }) => group !== "other").flatMap(({ verses: at }) => at)
    const alike = found.results.find(isOwn)
    if (alike && alike.verses.length <= new Set(ofRoot.map((verse) => verse.verseNumberToQuran)).size) return found
    const inText = words.find((word) => bareLetters(word) === own && rootOf(word))
    const other = inText && run(typed, rootOf(inText))
    return other?.results.some(({ word }) => bareLetters(word) === own) ? other : found
  }

  const found = runMeant()
  if (found.results.some(({ group }) => group === "exact")) return { ...found, near: null }

  // والقلم for قلم: the word, with something in front of it.
  if (nearestForm(found.results, typed) >= 0) return { ...found, near: null }

  // أَلَمْ for الم: it stands there with these letters, only under another root.
  const letters = bareLetters(typed)
  const stands = ({ word }) => bareLetters(word) === letters
  if (found.results.some(stands)) return { ...found, near: null }

  const near = nearWords(typed, plain, MOST_NEAR)
  if (!found.results.length && near.sure) {
    const [shown, ...others] = near.words
    // الموءدة is how the text writes الموءودة: the same word, nothing to explain.
    const isSame = sameLetters(shown, typed)
    return { ...run(shown.replace(/\u0670/g, "")), near: isSame ? null : { typed, shown, words: others } }
  }
  // The word may be part of others, or share only a root with them.
  const listed = (word) => found.results.slice(0, 60).some((item) => sameLetters(item.word, word))
  const ofRoot = !!found.root && found.results.some(({ group }) => group !== "other")
  return {
    ...found,
    // With its root on the screen, words that only look like it would lead away.
    near: { typed, shown: null, root: ofRoot ? found.root : null, words: ofRoot ? [] : near.words.filter((word) => !listed(word)) },
  }
}

// The words of the text that a typed word can stand for.
const formsOf = (typed, { words, plain }, withNear) => {
  const bare = withoutMarks(typed)
  const core = bare.replace(FRONT, "")
  const patterns = [generatePrefixedWordRegex(bare)]
  if (core.length > 2) patterns.push(generatePrefixedWordRegex(core))
  if (bare.length > 3) patterns.push(generatePhraseRegex(bare))
  // Other forms of its root count too, after the word itself: يسرًا for يسر.
  const root = bare.length > 2 ? rootOfTyped(bare, words) : null
  const related = root && !kindOf(root) ? words.filter((word) => rootOf(word) === root) : []
  for (const pattern of patterns) {
    const forms = words.filter((word) => pattern.test(word))
    if (forms.length) return { own: new Set(forms), all: new Set([...forms, ...related]) }
  }
  if (related.length) return { own: new Set(), all: new Set(related) }
  if (!withNear) return { own: new Set(), all: new Set() }
  const near = nearWords(bare, plain)
  const forms = near.sure ? words.filter((word) => sameLetters(word, near.words[0])) : []
  return { own: new Set(), all: new Set(forms) }
}

const MOST = 50
// A pasted page must not stop the screen: its first words are enough to find it, and
// mistyped words are looked for in short phrases only.
const MOST_WORDS = 12
const MOST_WORDS_NEAR = 8

// Several words that do not stand together as typed: the verses that have all of
// them, in any order, or else most of them. The closest together come first.
// { verses, marked, known } or null. `known` are the typed words the text has.
export const searchLoosely = (sentence, verses) => {
  const lists = wordIndex(verses)
  const typed = [...new Set(sentence.split(/\s+/).filter(Boolean))].slice(0, MOST_WORDS)
  const withNear = typed.length <= MOST_WORDS_NEAR
  const wanted = typed.map((word) => ({ word, ...formsOf(word, lists, withNear) }))
  const known = wanted.filter(({ own }) => own.size).map(({ word }) => word)

  const found = []
  for (const verse of verses) {
    const tokens = verse.verseText.split(" ")
    const places = wanted
      .map(({ all }) => tokens.flatMap((word, at) => (all.has(word) ? [at] : [])))
      .filter((at) => at.length)
    if (places.length < 2) continue
    // How far apart: from each place of the first word, the nearest of the others.
    const spread = Math.min(
      ...places[0].map((start) =>
        places.slice(1).reduce((sum, all) => sum + Math.min(...all.map((at) => Math.abs(at - start))), 0),
      ),
    )
    const same = wanted.filter(({ own }) => tokens.some((word) => own.has(word))).length
    found.push({ verse, score: places.length, same, spread })
  }
  const best = Math.max(0, ...found.map(({ score }) => score))
  // Two of five words say little: at least half, and only the fullest verses.
  if (best < 2 || best < typed.length / 2) return { verses: [], marked: [], known }

  const kept = found
    .filter(({ score }) => score === best)
    .sort((a, b) => b.same - a.same || a.spread - b.spread)
    .slice(0, MOST)
  const forms = new Set(wanted.flatMap(({ all }) => [...all]))
  const marked = new Set(
    kept.flatMap(({ verse }) => verse.verseText.split(" ").filter((word) => forms.has(word))),
  )
  return { verses: kept.map(({ verse }) => verse), marked: [...marked], known }
}
