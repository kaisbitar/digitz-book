// All words of the searched root as one choice, so its verses can be read
// together, in the order of the Quran.
export const ALL_FORMS = "*"

const isOfRoot = ({ group }) => group !== "other"

// Null when there is only one form: then the form itself shows everything.
export const allForms = (results = []) => {
  const forms = results.filter(isOfRoot)
  if (forms.length < 2) return null
  const verses = new Map()
  for (const { verses: own = [] } of forms) {
    for (const verse of own) verses.set(Number(verse.verseNumberToQuran), verse)
  }
  return {
    word: ALL_FORMS,
    count: forms.reduce((sum, { count = 0 }) => sum + count, 0),
    suras: [...new Set(forms.flatMap(({ suras = [] }) => suras))],
    verses: [...verses].sort(([a], [b]) => a - b).map(([, verse]) => verse),
  }
}

// The form of the root that stands in this verse.
export const formInVerse = (results = [], { verseNumberToQuran }) =>
  results.find(
    (item) =>
      isOfRoot(item) &&
      item.verses?.some((verse) => verse.verseNumberToQuran === verseNumberToQuran),
  )?.word || ""
