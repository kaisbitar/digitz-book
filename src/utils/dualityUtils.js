export const analyzeDuality = (quranFile) => {
  const firstFiftyVerses = quranFile.slice(0, 50)

  return firstFiftyVerses.map((verse) => {
    const words = verse.verseText.split(" ")
    const patterns = []

    for (let start = 0; start < words.length; start++) {
      for (
        let firstLength = 2;
        firstLength <= words.length - start;
        firstLength++
      ) {
        const firstSequence = words.slice(start, start + firstLength).join(" ")
        const firstCount = countLetters(firstSequence)

        const secondStart = start + firstLength

        for (
          let secondLength = 2;
          secondLength <= words.length - secondStart;
          secondLength++
        ) {
          const secondSequence = words
            .slice(secondStart, secondStart + secondLength)
            .join(" ")
          const secondCount = countLetters(secondSequence)

          if (secondCount === firstCount) {
            patterns.push({
              firstSequence,
              secondSequence,
              firstIndices: [start, start + firstLength - 1],
              secondIndices: [secondStart, secondStart + secondLength - 1],
              letterCount: firstCount,
              secondLetterCount: secondCount,
              difference: 0,
            })
          }
        }
      }
    }

    return {
      verseIndex: verse.verseIndex,
      fileName: verse.fileName,
      verseText: verse.verseText,
      patterns: patterns.sort((a, b) => b.letterCount - a.letterCount),
    }
  })
}

const countLetters = (text) => {
  const withoutDiacritics = text.replace(/[\u064B-\u065F\u0670\u0640]/g, "")
  const lettersOnly = withoutDiacritics.replace(/\s+/g, "")
  const letterCount = lettersOnly
    .replace(/[^\u0621-\u063A\u0641-\u064A]/g, "")
    .length

  return letterCount
}

export const analyzeExactSequences = (quranFile) => {
  return quranFile
    .map((verse) => {
      const words = verse.verseText.split(" ")
      const patterns = []

      for (let i = 1; i < words.length; i++) {
        const firstPart = words.slice(0, i).join(" ")
        const secondPart = words.slice(i).join(" ")

        const firstLetterCount = countLetters(firstPart)
        const secondLetterCount = countLetters(secondPart)

        if (firstLetterCount === secondLetterCount) {
          patterns.push({
            firstSequence: firstPart,
            secondSequence: secondPart,
            firstIndices: [0, i - 1],
            secondIndices: [i, words.length - 1],
            letterCount: firstLetterCount,
            secondLetterCount: secondLetterCount,
            difference: 0,
          })
        }
      }

      return {
        verseIndex: verse.verseIndex,
        fileName: verse.fileName,
        verseText: verse.verseText,
        patterns: patterns.sort((a, b) => b.letterCount - a.letterCount),
      }
    })
    .filter((verse) => verse.patterns.length > 0)
}

// One line for a verse: how many letters it has, and what divides them.
const wholeVerse = (verse, found) => {
  const words = verse.verseText.split(" ")
  return {
    verseIndex: verse.verseIndex,
    fileName: verse.fileName,
    verseText: verse.verseText,
    patterns: [{ firstIndices: [0, words.length - 1], secondIndices: [words.length, words.length - 1], ...found }],
  }
}

export const analyzeGoldenRatio = (quranFile) =>
  quranFile
    .map((verse) => ({ verse, totalCount: countLetters(verse.verseText) }))
    .filter(({ totalCount }) => totalCount && totalCount % 19 === 0)
    .map(({ verse, totalCount }) => wholeVerse(verse, { totalCount, factor19: totalCount / 19 }))

export const analyzeNumberDivisibility = (quranFile) =>
  quranFile.slice(0, 50).flatMap((verse) => {
    const totalCount = countLetters(verse.verseText)
    const divisors = Array.from({ length: Math.max(0, Math.floor(totalCount / 2) - 1) }, (_, at) => at + 2).filter(
      (divisor) => totalCount % divisor === 0,
    )
    return divisors.length ? [wholeVerse(verse, { totalCount, divisor: divisors.join("، ") })] : []
  })
