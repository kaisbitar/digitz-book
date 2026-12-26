import { ref, computed } from "vue"
import { useSearchTarteel } from "@/hooks/useSearchTarteel"
import { nearWords } from "@/utils/nearWords"
import { searchLoosely, searchWord, withoutVowels, wordIndex } from "@/utils/typedSearch"
import { createArabicPattern } from "@/utils/arabicUtils"
import { cleanSearch, withoutMarks } from "@/utils/searchText"
import { generateWholeWordRegex } from "@/utils/wordFilter/regexGenerators"

const SUGGESTION_LIMIT = 200
const VERSE_SUGGESTION_LIMIT = 20000

// Strip vowels only. Keep the dagger alif so the suggestion stays the Quran spelling.
const normalizeWord = withoutVowels

const suggestWords = (prefix, entries) => {
  const regex = new RegExp(`^${createArabicPattern(prefix).source}`)
  const matches = []

  for (const [word, count] of entries) {
    if (!regex.test(word)) continue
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
      label: item.word,
      value: normalizeWord(item.word),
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

const verseSnippet = (text, match, partialEnd, exact) => {
  const aligned = wordEdgeMatch(text, match, partialEnd, exact)
  if (!aligned) return null

  let wordStart = aligned.index
  while (wordStart > 0 && text[wordStart - 1] !== " ") wordStart--

  let end = aligned.index + aligned[0].length
  while (end < text.length && text[end] !== " ") end++

  const extra = text
    .slice(end)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, EXTRA_WORDS)

  const typedHead = text.slice(aligned.index, end).trim()
  const fullHead = text.slice(wordStart, end).trim()
  const tail = [typedHead, ...extra].filter(Boolean).join(" ")
  const value = [fullHead, ...extra].filter(Boolean).join(" ")
  const startsMidWord = wordStart < aligned.index

  return {
    label: startsMidWord ? `..${tail}` : value,
    value,
  }
}

const suggestVerses = (raw, file, exact) => {
  const trimmed = raw.trim()
  if (!trimmed) return []

  const partialEnd = !/\s$/.test(raw)
  const prefix = new RegExp(`^${createArabicPattern(trimmed).source}`)
  const inside = createArabicPattern(trimmed)
  const found = new Map()

  const push = (text, match) => {
    const snippet = verseSnippet(text, match, partialEnd, exact)
    if (!snippet) return
    const existing = found.get(snippet.value)
    if (existing) {
      existing.count += 1
      return
    }
    if (found.size >= VERSE_SUGGESTION_LIMIT) return
    found.set(snippet.value, { ...snippet, count: 1 })
  }

  const verses = []
  for (const verse of file || []) {
    const text = normalizeVerse(verse.verseText)
    if (!text) continue
    verses.push(text)
  }

  for (const text of verses) {
    const prefixMatch = text.match(prefix)
    if (prefixMatch) {
      push(text, prefixMatch)
      continue
    }
    push(text, text.match(inside))
  }

  return [...found.values()].sort((a, b) => b.count - a.count)
}

export function useAutoComplete(dataStore, tarteelStore) {
  const tarteel = ref("")
  const menu = ref(false)
  const currentLetter = ref("")
  const filteredList = ref([])
  const checkedItems = ref([])
  const suggestions = ref([])
  const includeTashkeel = ref(false)
  const exactVerseMatch = ref(true)

  const currentWordsList = computed(() => filteredList.value)
  const totalWordsCount = computed(() => currentWordsList.value.length)
  const hasSuggestions = computed(() => suggestions.value.length > 0)

  const menuSuggestions = computed(() => {
    const raw = cleanSearch(tarteel.value)
    const text = raw.trim()
    if (!text) return []

    const file = dataStore.getOneQuranFile
    if (!file?.length) return []

    if (raw.includes(" ")) {
      const found = suggestVerses(raw, file, exactVerseMatch.value)
      return found.length ? found : suggestVerses(withoutMarks(raw), file, exactVerseMatch.value)
    }

    const { vocal, plain } = wordIndex(file)
    const starting = suggestWords(text, includeTashkeel.value ? vocal : plain)
    if (starting.length || text.length < 3) return starting
    // No word begins like this: the nearest ones.
    return nearWords(text, plain).words.map((word) => ({
      label: word,
      value: word,
      count: plain.find(([item]) => item === word)[1],
    }))
  })

  const { setTarteel } = useSearchTarteel()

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

  const matchesPhrase = (verseText, raw, exact) => {
    const sentence = raw.trim()
    if (!sentence) return false

    const partialEnd = !/\s$/.test(raw)
    const pattern = createArabicPattern(sentence, "g")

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
    const find = (exact) => file.filter((verse) => matchesPhrase(verse.verseText, phrase, exact))
    let filteredVerses = find(exactVerseMatch.value)
    if (!filteredVerses.length && withoutMarks(raw) !== raw) {
      phrase = withoutMarks(raw)
      filteredVerses = find(exactVerseMatch.value)
    }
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
    filteredList.value.word = sentence
    filteredList.value.wordRoot = null
  }

  const toggleMenu = (isOpen = true) => {
    menu.value = isOpen
  }

  const handleInputChange = async (value) => {
    if (!value) {
      clearInput()
      return false
    }

    tarteel.value = value
    currentLetter.value = value[value.length - 1]
    toggleMenu()

    const results = await debouncedSearch(value)

    // If results is null, it means the search was cancelled by a newer one.
    // Return true to maintain "success" state while typing.
    if (results === null) return true

    return results
  }

  const applySuggestion = (suggestedWord) => {
    tarteel.value = suggestedWord
    suggestions.value = []
    return handleInputChange(suggestedWord)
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
        currentLetter.value = value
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
    currentLetter.value = value[value.length - 1]
    return executeSearch(value)
  }

  const clearInput = () => {
    tarteel.value = ""
    currentLetter.value = ""
    filteredList.value = []
    toggleMenu()
  }

  const updateFilteredList = (newItems) => {
    filteredList.value = newItems
  }

  const storeTarteels = (items) => {
    setTarteel(items, tarteel.value)
  }

  const updateCheckedItems = (newItems) => {
    checkedItems.value = newItems
  }

  const setTashkeelOption = (value) => {
    includeTashkeel.value = value
    if (tarteel.value) {
      handleInputChange(tarteel.value)
    }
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
    menu,
    currentLetter,
    currentWordsList,
    totalWordsCount,
    checkedItems,
    suggestions,
    includeTashkeel,
    hasSuggestions,
    menuSuggestions,
    exactVerseMatch,
    handleInputChange,
    searchNow,
    toggleMenu,
    clearInput,
    updateFilteredList,
    storeTarteels,
    updateCheckedItems,
    applySuggestion,
    setTashkeelOption,
  }
}
