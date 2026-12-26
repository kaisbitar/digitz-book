// What the reader typed or pasted, made ready to search. It is never shown or
// saved as the text of the Quran.
import {
  generatePrefixedWordRegex,
  generateWholeWordRegex,
} from "@/utils/wordFilter/regexGenerators"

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

// Which of the found forms to open for a typed word: the same one, or the nearest,
// والعصر for العصر and بقرة for البقرة. -1 when none is near.
export const nearestForm = (results, typed) => {
  const same = results.findIndex((item) => item.group === "exact" || item.word === typed)
  if (same >= 0) return same
  let best = -1
  results.forEach(({ near }, at) => {
    if (near && (best < 0 || near < results[best].near)) best = at
  })
  return best
}
