import { ref, computed, onUnmounted, watch } from "vue"
import { nearWords } from "@/utils/nearWords"
import { searchLoosely, searchWord, withoutVowels, wordIndex } from "@/utils/typedSearch"
import { createArabicPattern } from "@/utils/arabicUtils"
import { cleanSearch, withoutMarks } from "@/utils/searchText"
import { generateWholeWordRegex } from "@/utils/wordFilter/regexGenerators"
import { fullWord } from "@/utils/writtenForm"
import { isPassage, versesHolding } from "@/utils/passages"

const SUGGESTION_LIMIT = 200
const VERSE_SUGGESTION_LIMIT = 20000

// Strip vowels only. Keep the dagger alif so the suggestion stays the Quran spelling.
const normalizeWord = withoutVowels

const suggestWords = (prefix, entries, { withVowels = false } = {}) => {
  const regex = new RegExp(`^${createArabicPattern(prefix).source}`)
  // With its article the word may stand far more often: الفرقان for فرقان, اليل for ليل.
  const known = [`ال${prefix}`, ...(prefix[0] === "ل" ? [`ال${prefix.slice(1)}`] : [])]
  const matches = []

  for (const [word, count] of entries) {
    if (!regex.test(word) && !(prefix.length > 2 && known.includes(word))) continue
    matches.push({ word, count })
  }

  return matches
    .sort(
      (a, b) =>
        (b.word === prefix) - (a.word === prefix) ||
        b.count - a.count ||
        a.word.length - b.word.length,
    )
    .slice(0, SUGGESTION_LIMIT)
    .map((item) => ({
      label: fullWord(item.word),
      // With its vowels مَن is picked, not مِن.
      value: fullWord(withVowels ? item.word : normalizeWord(item.word)),
      count: item.count,
    }))
}

const normalizeVerse = (text) => normalizeWord(text).replace(/\s+/g, " ").trim()

// Verse search starts only after the first letter after a space
export const isPhraseSearch = (raw = "") => /\s\S/.test(raw)

const wordEdgeMatch = (text, match, partialEnd, exact) => {
  if (!match || match.index == null) return null
  const start = match.index
  if (exact && start > 0 && text[start - 1] !== " ") return null
  if (partialEnd) return match
  const end = start + match[0].length
  const afterOk = end === text.length || text[end] === " "
  if (!afterOk) return null
  return match
}

const EXTRA_WORDS = 4

const wordsBefore = (text) => (text.match(/\s+/g) || []).length
const verseSnippet = (text, words, match, partialEnd, exact) => {
  const aligned = wordEdgeMatch(text, match, partialEnd, exact)
  if (!aligned) return null
  const first = wordsBefore(text.slice(0, aligned.index))
  const last = first + wordsBefore(aligned[0].trimEnd())
  const value = words.slice(first, last + 1 + EXTRA_WORDS).join(" ")
  const startsMidWord = aligned.index > 0 && text[aligned.index - 1] !== " "
  return { label: startsMidWord ? `..${value}` : value, value }
}

// The verses with the words of the full text beside them, without vowels: the search reads
// the copy made for counting, the list shows the words as they are written. Made once.
let source = null
let lines = []
const linesOf = (file, printed) => {
  const texts = printed?.length === file.length ? printed : null
  if (source !== (texts || file)) {
    source = texts || file
    lines = file.map(({ verseText }, at) => ({
      text: verseText,
      words: normalizeVerse(texts ? texts[at] : verseText).split(" "),
    }))
  }
  return lines
}

const suggestVerses = (raw, file, printed, exact) => {
  const trimmed = raw.trim()
  // A long passage stands in one or two verses: Enter leads there.
  if (!trimmed || isPassage(trimmed)) return []

  const partialEnd = !/\s$/.test(raw)
  const inside = createArabicPattern(trimmed)
  const prefix = new RegExp(`^${inside.source}`)
  const found = new Map()
  for (const { text, words } of linesOf(file, printed)) {
    const match = text.match(prefix) || text.match(inside)
    const snippet = match && verseSnippet(text, words, match, partialEnd, exact)
    if (!snippet) continue
    const existing = found.get(snippet.value)
    if (existing) existing.count += 1
    else if (found.size < VERSE_SUGGESTION_LIMIT) found.set(snippet.value, { ...snippet, count: 1 })
  }
  return [...found.values()].sort((a, b) => b.count - a.count)
}

export function useAutoComplete(dataStore) {
  const tarteel = ref("")
  const filteredList = ref([])
  const suggestions = ref([])
  const includeTashkeel = ref(false)
  const exactVerseMatch = ref(true)

  const currentWordsList = computed(() => filteredList.value)

  // What the list under the field offers. Words that begin like the typed one come at
  // once; phrases and near words walk through the whole text, after a short rest.
  const menuSuggestions = ref([])
  const REST = 180
  let rest = null
  const suggest = () => {
    clearTimeout(rest)
    const raw = cleanSearch(tarteel.value)
    const text = raw.trim()
    const file = dataStore.getOneQuranFile
    if (!text || !file?.length) return (menuSuggestions.value = [])

    if (raw.includes(" ")) {
      rest = setTimeout(() => {
        const printed = dataStore.allVersesWithTashkeel
        const found = suggestVerses(raw, file, printed, exactVerseMatch.value)
        const plain = withoutMarks(raw)
        menuSuggestions.value = found.length || plain === raw ? found : suggestVerses(plain, file, printed, exactVerseMatch.value)
      }, REST)
      return
    }

    const { vocal, plain } = wordIndex(file)
    menuSuggestions.value = suggestWords(text, includeTashkeel.value ? vocal : plain, { withVowels: includeTashkeel.value })
    if (menuSuggestions.value.length || text.length < 3) return
    // No word begins like this: the nearest ones.
    rest = setTimeout(() => {
      menuSuggestions.value = nearWords(text, plain).words.map((word) => ({
        label: fullWord(word),
        value: fullWord(word),
        isNear: true,
        count: plain.find(([item]) => item === word)[1],
      }))
    }, REST)
  }
  watch([tarteel, includeTashkeel, exactVerseMatch, () => dataStore.getOneQuranFile?.length], suggest)
  onUnmounted(() => clearTimeout(rest))

  const updateFilteredWords = async (word) => {
    const { results, root, near } = searchWord(word, dataStore.getOneQuranFile, {
      withVowels: includeTashkeel.value,
    })
    suggestions.value = results.length ? [] : near.words.slice(0, 8)
    filteredList.value = results.map((item) => ({ ...item }))
    filteredList.value.wordRoot = root
    filteredList.value.word = word
    filteredList.value.near = near
  }

  // Does a verse hold these words? The patterns are made once for all verses.
  const phraseMatcher = (raw, exact) => {
    const sentence = raw.trim()
    if (!sentence) return () => false
    const partialEnd = !/\s$/.test(raw)
    const first = createArabicPattern(sentence)
    const pattern = createArabicPattern(sentence, "g")
    return (verseText) => first.test(verseText) && matchesPhrase(verseText, pattern, exact, partialEnd)
  }
  const matchesPhrase = (verseText, pattern, exact, partialEnd) => {
    for (const match of verseText.matchAll(pattern)) {
      if (!exact) return true
      const start = match.index
      if (start > 0 && verseText[start - 1] !== " ") continue
      if (partialEnd) return true
      const end = start + match[0].length
      if (end === verseText.length || verseText[end] === " ") return true
    }

    return false
  }

  const toVerseItems = (verses) =>
    verses.map(({ fileName, verseIndex, verseNumberToQuran, verseText }) => ({
      fileName,
      verseIndex,
      verseNumberToQuran,
      verseText,
    }))

  const toPhraseItem = (phrase, verses, group) => {
    const suras = [
      ...new Set(verses.map((verse) => verse.fileName.replace(/[0-9]/g, ""))),
    ]
    return {
      word: phrase,
      exact: group === "exact" && exactVerseMatch.value,
      count: verses.length,
      group,
      uniqueSuraCount: suras.length,
      suras,
      verses: toVerseItems(verses),
    }
  }

  const collectSimilarPhrases = (firstWord, excludePhrase, file) => {
    const firstRx = generateWholeWordRegex(firstWord)
    const fold = (text) =>
      normalizeWord(text).replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه")
    const exclude = fold(excludePhrase)
    const found = new Map()

    for (const verse of file || []) {
      const tokens = normalizeVerse(verse.verseText).split(" ")
      for (let i = 0; i < tokens.length - 1; i++) {
        if (!firstRx.test(tokens[i])) continue
        const phrase = `${tokens[i]} ${tokens[i + 1]}`
        if (fold(phrase) === exclude) continue
        if (!found.has(phrase)) found.set(phrase, [])
        found.get(phrase).push(verse)
      }
    }

    return [...found.entries()]
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 40)
      .map(([phrase, verses]) => toPhraseItem(phrase, verses, "attached"))
  }

  const updateFilteredVerses = (raw) => {
    filteredList.value = []

    const file = dataStore.getOneQuranFile
    // The vowels typed count, unless nothing is written with them like that.
    let phrase = raw
    const find = (exact) => {
      if (isPassage(phrase)) return versesHolding(phrase, file, dataStore.allVersesWithTashkeel)
      const holdsIt = phraseMatcher(phrase, exact)
      return file.filter((verse) => holdsIt(verse.verseText))
    }
    let filteredVerses = find(exactVerseMatch.value)
    if (!filteredVerses.length && withoutMarks(raw) !== raw) {
      phrase = withoutMarks(raw)
      filteredVerses = find(exactVerseMatch.value)
    }
    // Found by its letters, so marked by them too: the copy has some vowels elsewhere.
    if (isPassage(phrase)) phrase = withoutMarks(phrase)
    const sentence = phrase.trim()
    // "أولي الأبصار" stands in the text only as لِأولي الأبصار: say so, instead of
    // saying that it is not there.
    const attached = !filteredVerses.length && exactVerseMatch.value
    if (attached) filteredVerses = find(false)

    if (filteredVerses.length === 0) {
      const { verses, marked, known } = searchLoosely(sentence, file)
      suggestions.value = verses.length ? [] : known
      filteredList.value = verses.length
        ? [{ ...toPhraseItem(sentence, verses, "exact"), exact: false, loose: true, marked }]
        : []
      return
    }
    suggestions.value = []

    // Beside "أقيموا الصلاة" stands وأقيموا الصلاة, in more verses: offered, not hidden.
    const all = exactVerseMatch.value && !attached ? find(false) : []
    const wider = all.length > filteredVerses.length && {
      ...toPhraseItem(sentence, all, "exact"),
      exact: false,
      isWider: true,
    }

    const firstWord = sentence.split(/\s+/).filter(Boolean)[0]
    filteredList.value = [
      {
        ...toPhraseItem(sentence, filteredVerses, "exact"),
        ...(wider && { wider }),
        ...(attached && { attached, exact: false }),
      },
      ...collectSimilarPhrases(firstWord, sentence, file),
    ]
    filteredList.value.word = raw.trim()
    filteredList.value.wordRoot = null
  }

  // null: a newer letter has taken over, and this search says nothing.
  const handleInputChange = async (value) => {
    if (!value) {
      clearInput()
      return false
    }
    tarteel.value = value
    return debouncedSearch(value)
  }

  const executeSearch = async (typed) => {
    const value = cleanSearch(typed)
    // Nothing in it that could stand in the text.
    if (typed && !value.trim()) {
      filteredList.value = []
      suggestions.value = []
      return false
    }
    try {
      if (value.length === 0) {
        tarteel.value = value
        return true
      }

      // A single letter only drives the letters chart, so skip the full scan.
      if (value.trim().length <= 1) {
        filteredList.value = []
        suggestions.value = []
        return true
      }

      if (!isPhraseSearch(value)) {
        await updateFilteredWords(value.trim())
        return filteredList.value.length > 0
      }

      updateFilteredVerses(value)
      return filteredList.value.length > 0
    } catch (error) {
      console.error("Error in search:", error)
      return false
    }
  }

  const debouncedSearch = debounce(executeSearch, 300)

  const searchNow = async (value) => {
    debouncedSearch.cancel()
    if (!value) {
      clearInput()
      return false
    }

    tarteel.value = value
    return executeSearch(value)
  }

  const clearInput = () => {
    debouncedSearch.cancel()
    tarteel.value = ""
    filteredList.value = []
  }

  function debounce(func, wait) {
    let timeout
    let prevResolve = null

    function executedFunction(...args) {
      if (prevResolve) prevResolve(null)

      return new Promise((resolve) => {
        prevResolve = resolve

        const later = async () => {
          timeout = null
          prevResolve = null
          const result = await func(...args)
          resolve(result)
        }

        clearTimeout(timeout)
        timeout = setTimeout(later, wait)
      })
    }

    executedFunction.cancel = () => {
      clearTimeout(timeout)
      timeout = null
      if (!prevResolve) return
      prevResolve(null)
      prevResolve = null
    }

    return executedFunction
  }

  return {
    tarteel,
    currentWordsList,
    suggestions,
    includeTashkeel,
    menuSuggestions,
    exactVerseMatch,
    handleInputChange,
    searchNow,
    clearInput,
  }
}
