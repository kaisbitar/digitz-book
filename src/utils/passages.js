// A passage of several words, typed or pasted from any printed text: found by its letters
// alone, without vowels and hamzas. The copies made here only serve the comparison.
import { spelledPlainly } from "@/utils/nearWords"

const LONG = 8
export const isPassage = (text) => String(text || "").trim().split(/\s+/).length >= LONG

const lettersOf = (text) =>
  String(text || "")
    .trim()
    .split(/\s+/)
    .map(spelledPlainly)
    .filter(Boolean)
    .join(" ")
    // يا أيها is written as one word in the text: يٰأيها.
    .replace(/(^| )([وف]?[يه])ا (?=\S)/g, "$1$2ا")
    .replace(/اا+/g, "ا")

// `printed` is the full text, verse by verse; until it is here the copy for counting serves.
let source = null
let letters = []
export const versesHolding = (text, verses, printed) => {
  const texts = printed?.length === verses.length ? printed : null
  if (source !== (texts || verses)) {
    source = texts || verses
    letters = verses.map(({ verseText }, at) => ` ${lettersOf(texts ? texts[at] : verseText)} `)
  }
  // The last word may still be on its way.
  const wanted = ` ${lettersOf(text)}`
  return wanted.length > 1 ? verses.filter((_, at) => letters[at].includes(wanted)) : []
}
