// What the reader typed or pasted, made ready to search. It is never shown or
// saved as the text of the Quran.
import {
  generatePrefixedWordRegex,
  generateWholeWordRegex,
} from "@/utils/wordFilter/regexGenerators"
import { fullWord } from "@/utils/writtenForm"

const NOT_A_LETTER = /[^\u0621-\u063A\u0641-\u0652\u0653-\u065F\u0670\u0671\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED\u08D3-\u08FF\s]/g

// Without what stands around the words: ، ؛ ؟ ۝, verse numbers, brackets, tatweel.
export const cleanSearch = (text) =>
  String(text ?? "")
    // Persian and Urdu keyboards have their own ك, ي and ه.
    .replace(/ک/g, "ك")
    .replace(/[یے]/g, "ي")
    .replace(/[ہەھ]/g, "ه")
    .replace(/\u0640\u0654/g, "ئ")
    .replace(/\u0640/g, "")
    .replace(NOT_A_LETTER, " ")
    // As in the text: the shadda before its vowel.
    .replace(/([\u064B-\u0650\u0652\u0670]+)\u0651/g, "\u0651$1")
    .replace(/\s+/g, " ")
    .replace(/^ /, "")

// Without vowels and the marks of a printed mushaf, which our copy has not. The
// small alef stays: it is a letter here.
export const withoutMarks = (text) =>
  String(text ?? "")
    .replace(/[\u064B-\u065F\u06D6-\u06ED\u08D3-\u08FF]/g, "")
    .replace(/ءا(?=[ء-ي])/g, "آ")

// و, ال and the like, in front of a word.
export const FRONT = /^[وف]?(?:[بك]?ال|لل)/

// Patterns for what a typed word may stand for, the likeliest first: the word with
// something in front of it, its final alef as ى, the word without its article.
export const meantForms = (typed) => {
  if (/\s/.test(typed)) return []
  const plain = withoutMarks(typed)
  const core = plain.replace(FRONT, "")
  const patterns = [generatePrefixedWordRegex(plain)]
  if (/ا$/.test(plain)) patterns.push(generatePrefixedWordRegex(plain.replace(/ا$/, "ى")))
  if (core.length > 2) patterns.push(generateWholeWordRegex(core), generatePrefixedWordRegex(core))
  return patterns
}

const letters = (word) => withoutMarks(word).replace(/\u0670/g, "")

// Which of the found forms to open for a typed word: the same one, or the nearest,
// والعصر for العصر and بقرة for البقرة. -1 when none is near.
export const nearestForm = (results, typed) => {
  // Picked or typed with its vowels: مَن is not مِن.
  if (/[\u064B-\u0652]/.test(typed)) {
    const very = results.findIndex(({ word }) => word === typed || fullWord(word) === typed)
    if (very >= 0) return very
  }
  const same = results.flatMap(({ group, word }, at) => (group === "exact" || word === typed ? [at] : []))
  if (same.length) {
    // رحمت counts as رحمة too: the one with the letters that were typed comes first,
    // else the one that stands most often. A final ه is also how ة is typed.
    const written = /[هة]?$/.exec(letters(typed))[0] === "ه" ? -1 : same.findIndex((at) => letters(results[at].word) === letters(typed))
    if (written >= 0) return same[written]
    // The text also writes ة as ت (ابنت عمران); with ه it is another word, his son.
    const likely = /ة$/.test(letters(typed)) ? same.filter((at) => !/ه$/.test(letters(results[at].word))) : same
    return (likely.length ? likely : same).reduce((best, at) => (results[at].verses.length > results[best].verses.length ? at : best))
  }
  // ألم stands in the text, only not as a form of the root ألم. A root that is not a word
  // itself opens its own forms, unless the other word is the more frequent: يسر.
  const own = results.findIndex(({ word }) => letters(word) === letters(typed))
  if (own >= 0) {
    const { group, verses } = results[own]
    const ofRoot = results.filter((item) => item.group !== "other").flatMap((item) => item.verses)
    if (group !== "other" || verses.length > new Set(ofRoot.map((verse) => verse.verseNumberToQuran)).size) return own
  }
  // The typed word itself with something in front of it, الأمانة for أمانة, before one that only
  // sounds like it: الأمٰنٰت. Or with the alef of its ending: سراجا for سراج. Of those the
  // one that stands most often.
  const wanted = withoutMarks(typed)
  const alike = (word) => [letters(word), withoutMarks(word).replace(/\u0670/g, "ا")].some((form) => [wanted, `${wanted}ا`].includes(form.replace(FRONT, "")))
  const inside = results.flatMap(({ group, word }, at) => (group !== "other" && alike(word) ? [at] : []))
  if (inside.length) return inside.reduce((best, at) => (results[at].verses.length > results[best].verses.length ? at : best))
  let best = -1
  results.forEach(({ near }, at) => {
    if (near && (best < 0 || near < results[best].near)) best = at
  })
  return best
}

// The letters at the end that a search takes for one another tell words apart:
// رحمة is not رَحِمَهُ, علي is not على.
export const endingOf = (word) => /[ةهتىي]?$/.exec(withoutMarks(word).replace(/[\u0670ء]$/, ""))[0]
