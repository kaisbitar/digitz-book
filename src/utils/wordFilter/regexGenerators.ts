import { getCharVariations } from './characterVariations'

// Optional tashkeel / Quranic marks that may follow any letter.
export const TASHKEEL_PATTERN =
  '[\u064B-\u0652\u0670\u0656-\u065F\u0610-\u061A\u06D6-\u06ED]*'

// The Quran text writes many long alefs as a dagger-alef mark instead of a letter.
const DAGGER_ALEF = '\u0670'
const ALEF_LETTERS = new Set(['ا', 'أ', 'إ', 'آ', 'ٱ'])

// Escape characters that are special inside a regex character class.
const escapeForClass = (char: string): string => char.replace(/[\\\]^-]/g, '\\$&')

// A character class matching a letter and all of its variations.
const charClass = (char: string): string =>
  `[${getCharVariations(char).map(escapeForClass).join('')}]`

// A letter pattern. A typed alef in the middle of a word also matches the
// dagger-alef mark, so "الكتاب" finds the stored "الكِتَٰب".
const letterPattern = (char: string, isWordStart: boolean): string => {
  if (isWordStart || !ALEF_LETTERS.has(char)) return charClass(char)
  return `(?:${DAGGER_ALEF}|${charClass(char)})`
}

export const generateStrictSearchRegex = (search: string): RegExp => {
  const allowedExtras = '[يوا]'

  const searchRegex = search
    .split("")
    .map((char, index) => {
      // Add tashkeel pattern after each character variation
      return `${letterPattern(char, index === 0)}${TASHKEEL_PATTERN}(?:${allowedExtras}*?)`
    })
    .join("")

  // No "g" flag: a global regex keeps lastIndex between .test() calls,
  // which both slows the hot loop and can skip valid matches.
  return new RegExp(searchRegex)
}

// Everyday spelling is not the Quran's: الليل stands there as الَّيل, الصلاة as
// الصلوٰة, سواها as سوّيٰها, and يا أيها is one word. The rules below let what is
// typed match how the text is written. They only read the text.
const HAMZAS = new Set(['ء', 'ئ', 'ؤ', 'أ'])
const TWO_VOWELS = '[\u064B-\u0650\u0652]\u0651?[\u064B-\u0650\u0652]'
const VOWELS = '[\u064B-\u0652]*'
// Endings before which a long final ى is typed as an alef: هداكم for هديٰكم, التوراة for التورىٰة.
const SUFFIX = /^(?:ة|ك|كم|كما|كن|ه|ها|هم|هما|هن|ني|نا)$/
const isMark = (char: string): boolean => new RegExp(TASHKEEL_PATTERN.replace('*', '')).test(char)

// Of بَرِيءٌ and النَّسِيءُ the copy we search has only بَرِيٌ and النَّسِيُ: one vowel is left of
// the hamza. Only for words that end so: with any other, the vowel of a common word
// would be taken for a hamza.
const wordPattern = (word: string): string => {
  const written = writtenPattern(word)
  if (!/.يء$/.test(word)) return written
  return `(?:${written}|${writtenPattern(word.slice(0, -2))}[يى][\u064B-\u0650](?=\\s|$))`
}

const writtenPattern = (word: string): string => {
  const chars = [...word]

  const letters = chars.map((char, index) => {
    const isStart = index === 0
    const before = chars[index - 1]
    const after = chars.slice(index + 1).filter((item) => !isMark(item)).join('')
    let letter = letterPattern(char, isStart)

    if (!isStart && ALEF_LETTERS.has(char)) {
      const others = []
      if (/^[ةه]?$/.test(after)) others.push(`و${DAGGER_ALEF}ا?`)
      if (SUFFIX.test(after)) others.push(`[ىي]${VOWELS}${DAGGER_ALEF}`)
      if (others.length) letter = `(?:${[letter, ...others].join('|')})`
      // أيّهَ المؤمنون, 24:31, 43:49 and 55:31.
      if (!after && /[اأ]يه$/.test(chars.slice(0, index).join(''))) letter += '?'
    }
    // The second ل of الليل, and the second و of داوود.
    if (char === 'ل' && before === 'ل' && chars[index - 2] === 'ا' && /^[ياذ]/.test(after)) letter += '?'
    if (char === 'و' && before === 'و') letter += '?'
    // الموءودة is الموءدة there. Not at the end of a verb: جاءوك is not جاءك.
    if (char === 'و' && before === 'ء' && chars[index - 2] === 'و' && /^[^ا]/.test(after)) letter += '?'
    // إبراهيم is إِبْرَٰهِمَ in the second sura, without ي.
    if (char === 'ي' && after === 'م' && /[إا]بر[اٰ]?ه$/.test(chars.slice(0, index).filter((item) => item === DAGGER_ALEF || !isMark(item)).join(''))) letter += '?'
    return letter
  })

  return letters
    .map((letter, index) => {
      if (index === 0 || !HAMZAS.has(chars[index])) return `${letter}${TASHKEEL_PATTERN}`
      // The copy we search lacks some hamzas. The letter before then carries two
      // vowels, شَيٍْ for شَيْءٍ, or the letter after: أَفِْدَةً. (The pattern of the
      // letter before gives them back.)
      return `(?:${letter}|${TWO_VOWELS}|(?=[ء-ي]${TWO_VOWELS}))${TASHKEEL_PATTERN}`
    })
    .join('')
}

/**
 * Matches a whole word (same letter variations, tashkeel and dagger-alef
 * tolerance as search) with no extra letters and no partial matches.
 */
export const generateWholeWordRegex = (word: string): RegExp => new RegExp(`^${wordPattern(word)}$`)

// The same word, or with what the text writes in front of it: والعصر for العصر.
export const generatePrefixedWordRegex = (word: string): RegExp =>
  new RegExp(`^(?:[وفبكل]${TASHKEEL_PATTERN}){0,2}(?:[اٱ]?ل${TASHKEEL_PATTERN})?${wordPattern(word)}$`)

/**
 * Regex for searching verses / phrases with the same letter variations and
 * tashkeel tolerance as word search. Runs of whitespace match any whitespace.
 * Pass "g" as flags when the regex is used for replace/highlighting.
 */
export const generatePhraseRegex = (text: string, flags: string = ""): RegExp => {
  const words = text.split(/\s+/)
  const pattern = words
    .map((word, index) => {
      if (!word || index === words.length - 1) return wordPattern(word)
      // يا and ها are written together with the word they call, never apart.
      const call = /^([وف]?)([يه])ا$/.exec(word)
      if (call) return `${wordPattern(call[1])}${call[2]}${VOWELS}${DAGGER_ALEF}${VOWELS}`
      // A final و may carry an alef: يمحوا الله.
      return `${wordPattern(word)}${word.endsWith('و') ? 'ا?' : ''}\\s+`
    })
    .join('')

  return new RegExp(pattern, flags)
}
