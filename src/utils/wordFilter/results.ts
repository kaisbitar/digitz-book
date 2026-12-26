import { Results, SortedResultItem, FilterResult } from './types'

// The typed word first, then the words of its root, then those that only share
// its letters.
const ORDER = ['exact', 'root', 'other']

export const groupResults = (results: Results): SortedResultItem[] =>
  Object.entries(results)
    .map(([word, { count, verses, group, near }]) => ({ word, count, verses, group, near }))
    .sort((a, b) => ORDER.indexOf(a.group) - ORDER.indexOf(b.group))

export const formatResults = (sortedResults: SortedResultItem[]): FilterResult => {
    return {
        results: sortedResults.map(({ word, count, verses, group, near }) => {
          const uniqueSuraCount = new Set(
            Object.values(verses || {}).map(verse => verse.fileName)
          ).size

          const suras = new Set(
          Object.values(verses || {}).map(verse => verse.fileName.replace(/[0-9]/g, ""))
          )

          return {
            word,
            count,
            group,
            near,
            uniqueSuraCount: uniqueSuraCount,
            suras: Array.from(suras),
            verses: Object.entries(verses || []).map(
              ([key, { fileName, verseIndex, verseNumberToQuran, verseText }]) => ({
                fileName,
                verseIndex,
                verseNumberToQuran,
                verseText
              })
          ),
        }
      })
    }} 
