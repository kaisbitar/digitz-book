import { Match, Results, VerseObject } from './types'

const WHITESPACE_REGEX = /\s+/

// Adds the words of one verse that match. `matchOf` runs on the raw word: the
// marks must stay visible to it.
export const processVerse = (
  verseObj: VerseObject,
  matchOf: (rawWord: string) => Match | null,
  results: Results
): void => {
  const { verseText, fileName, verseIndex, verseNumberToQuran } = verseObj

  const createVerseEntry = () => ({
    count: 1,
    verseId: verseNumberToQuran,
    fileName,
    verseIndex,
    verseNumberToQuran,
    verseText,
    suraName: fileName.replace(/[0-9]/g, "")
  })

  for (const rawWord of verseText.split(WHITESPACE_REGEX)) {
    const match = matchOf(rawWord)
    if (!match) continue

    const item = (results[match.word] ??= { count: 0, group: match.group, verses: {} })
    item.count++
    // Two words can share the letters: السَّلْم before السَّلَٰم.
    if (match.group === 'exact') item.group = 'exact'
    // 1 is the nearest; 0 is not near at all.
    if (match.near && !(item.near && item.near <= match.near)) item.near = match.near
    const verseEntry = item.verses[verseNumberToQuran]
    if (verseEntry) verseEntry.count++
    else item.verses[verseNumberToQuran] = createVerseEntry()
  }
}
