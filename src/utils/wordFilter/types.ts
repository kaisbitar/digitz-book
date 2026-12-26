export interface CharVariations {
  [key: string]: string[]
}

export interface ResultItem {
  count: number
  group: GroupType
  near?: number
  verses: {
    [verse: string]: VerseEntry
  }
}

export interface VerseEntry {
  suraName: any
  count: number
  verseId: number
  fileName: string
  verseIndex: number
  verseNumberToQuran: number
  verseText: string
}

export interface Results {
  [word: string]: ResultItem
}

export type GroupType = 'exact' | 'attached' | 'root' | 'phonetic' | 'other'

// How a word of the text answers the search, and the name it is listed under.
export interface Match {
  word: string
  group: GroupType
  near?: number
}

export interface SortedResultItem {
  word: string
  count: number
  verses: Record<string, any>
  group: GroupType
  near?: number
}

export interface FormattedResult {
  word: string
  count: number
  verses: {
    fileName: string
    verseIndex: number
    verseNumberToQuran: number
    verseText: string
  }[]
}

export interface FilterResult {
  results: FormattedResult[]
  suggestions?: string[]
}

export interface VerseObject {
  fileName: string
  verseIndex: number
  verseNumberToQuran: number
  verseText: string
} 

export interface FilterOptions {
  removeTashkeel?: boolean
}