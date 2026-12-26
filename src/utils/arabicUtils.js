import { generatePhraseRegex } from "@/utils/wordFilter/regexGenerators"
import { endingOf, withoutMarks } from "@/utils/searchText"

/**
 * Removes tashkeel (diacritics) from Arabic text
 * @param {string} text - The Arabic text with tashkeel
 * @returns {string} - The text without tashkeel
 */
export const removeTashkeel = (text) => {
  if (!text) return text
  // Remove all tashkeel characters (Fatha, Kasra, Damma, Sukun, Shadda, etc.)
  return text.replace(/[\u064B-\u0652\u0670]/g, "")
}

/**
 * Creates a regex that matches text using the same rules as word search:
 * letter variations (ا/أ/إ/آ, ه/ة, ى/ي ...) and optional tashkeel.
 * @param {string} text - The Arabic text to match
 * @param {string} [flags] - RegExp flags. Omit "g" for .test()/.match() filtering.
 * @returns {RegExp}
 */
export const createArabicPattern = (text, flags = "") => {
  if (!text) return new RegExp("")
  return generatePhraseRegex(text, flags)
}

// What a text marks in these verses: { test, find, mark, isPart }. A word that stands there by
// itself is taken as a whole: من is not a part of يؤمنون. Otherwise the same word after
// و or ف (ورحمة), then another spelling of it (رحمت), and only what stands nowhere by
// itself, such as a word that is still being typed, is found inside others.
// The verse stays as it is; `mark` only puts a coloured background around the place.
const NOTHING = { test: () => false, find: () => [], mark: (text) => text, isPart: false }
const matchers = new WeakMap()
export const matcherOf = (text, verses) => {
  const wanted = String(text || "").trim()
  if (!wanted || !verses?.length) return NOTHING
  if (!matchers.has(verses)) matchers.set(verses, new Map())
  const known = matchers.get(verses)
  if (!known.has(wanted)) known.set(wanted, makeMatcher(wanted, verses))
  return known.get(wanted)
}

const makeMatcher = (typed, verses) => {
  // موسىٰ is مُوسَى before a word with ال: the small alef after ى comes and goes.
  const wanted = typed.replace(/ىٰ/g, "ى")
  const { source } = generatePhraseRegex(wanted)
  const own = endingOf(wanted)
  const alone = `(^|\\s)(${source})(?=\\s|$)`
  const after = `(^|\\s)((?:[وف][\u064B-\u0652]*)?${source})(?=\\s|$)`
  const isOwn = (word) => endingOf(word) === own
  // Where only the hamza tells two words apart, the typed one is meant: الم, not أَلَمْ.
  const letters = withoutMarks(wanted).replace(/\u0670/g, "")
  const isExact = (word) => withoutMarks(word).replace(/\u0670/g, "") === letters
  const fold = (word) => withoutMarks(word).replace(/\u0670/g, "").replace(/[أإآٱ]/g, "ا")
  const isHamzaOnly = (words) => words.every((word) => fold(word) === fold(letters))
  const ways = [
    [alone, isOwn],
    [after, isOwn],
    [after, () => true],
    [`()(${source})`, () => true],
  ].map(([pattern, isMeant]) => {
    const regex = new RegExp(pattern, "g")
    // The places in a verse: [[from, to]].
    return (string) =>
      [...String(string).matchAll(regex)]
        .filter(({ 2: word }) => isMeant(word))
        .map(({ index, 1: before, 2: word }) => [index + before.length, index + before.length + word.length])
  })
  let find = ways.find((way) => verses.some(({ verseText }) => way(verseText).length)) || ways.at(-1)
  if (find === ways[0]) {
    const words = new Set(verses.flatMap(({ verseText }) => find(verseText).map(([from, to]) => verseText.slice(from, to))))
    if ([...words].some(isExact) && isHamzaOnly([...words])) {
      const all = find
      find = (string) => all(string).filter(([from, to]) => isExact(string.slice(from, to)))
    }
  }
  const mark = (string) => {
    let at = 0
    let marked = ""
    for (const [from, to] of find(string)) {
      marked += `${string.slice(at, from)}<span class="highlight-match">${string.slice(from, to)}</span>`
      at = to
    }
    return marked + string.slice(at)
  }
  // `isPart`: it stands nowhere by itself, only inside other words.
  return { test: (string) => find(string).length > 0, find, mark, isPart: find === ways.at(-1) }
}
