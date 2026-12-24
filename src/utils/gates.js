// Bawabat (بوابات): verses that end with two names of Allah side by side. The
// list is content, checked against the text by `npm run check:gates`; the words
// themselves always come from the Quran data.
import data from "@/assets/gates.json"
import { rootIndex } from "@/utils/rootFamily"
import { kindOf, rootOf } from "@/utils/roots"
import { shownText } from "@/utils/verseText"

const bare = (text) => text.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")

const read = ({ names, verses }) => ({
  key: names.join("-"),
  names,
  label: names.join(" "),
  refs: verses.split(" "),
})

export const GATES = data.gates.map(read)
// The same words, said of someone or something else (Yusuf in 12:55).
export const OTHERS = data.others.map(read)

export const gateByKey = (key) => GATES.find((gate) => gate.key === key)
export const othersOf = (gate) => OTHERS.filter((item) => item.key === gate.key)

const byVerse = new Map(GATES.flatMap((gate) => gate.refs.map((ref) => [ref, gate])))
export const refOf = ({ fileName, verseIndex }) => `${parseInt(fileName, 10)}:${verseIndex}`
export const gateOfVerse = (verse) => (verse?.fileName ? byVerse.get(refOf(verse)) : undefined)

// The gates of one sura in reading order: [{ verse, gate }].
export const pathOf = (sura) =>
  [...byVerse]
    .map(([ref, gate]) => [...ref.split(":").map(Number), gate])
    .filter(([number]) => number === sura)
    .sort((a, b) => a[1] - b[1])
    .map(([, verse, gate]) => ({ verse, gate }))

// The same two names the other way round.
export const reversedOf = (gate) => gateByKey([...gate.names].reverse().join("-"))

// Gates that share a name with this one, under that name.
export const neighboursOf = (gate) =>
  gate.names.map((name) => ({
    name,
    gates: GATES.filter(
      (other) => other !== gate && other !== reversedOf(gate) && other.names.includes(name),
    ),
  }))

// The verse in two parts, cut before its last two words. Nothing is changed:
// joined again they are the verse.
const splitEnding = (text) => {
  const at = text.search(/\S+\s+\S+\s*$/)
  return at < 0 ? [text, ""] : [text.slice(0, at), text.slice(at)]
}

// العليم, not عليم.
const hasArticle = (ending) =>
  /^[وفبك]?(?:[اٱ]ل|لل)/.test(bare(ending.trim().split(/\s+/).pop()))

// The words that lead into the two names: والله، وكان الله، إنه هو. One word, and
// those before it that belong to the same turn of phrase.
const OPENERS = new Set("إن فإن وإن أن وأن فأن كان وكان إنه فإنه وإنه إنك فإنك ربك".split(" "))
const leadOf = (start) => {
  const words = start.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return null
  let from = words.length - 1
  while (
    from > 0 &&
    (OPENERS.has(bare(words[from - 1])) || (bare(words[from]) === "كان" && bare(words[from - 1]) === "الله"))
  ) from--
  const lead = words.slice(from).join(" ")
  return { key: bare(lead), label: lead }
}

// One verse of a gate, ready to show.
export const readVerse = (verse) => {
  const [start, ending] = splitEnding(shownText(verse))
  return {
    ...verse,
    ref: refOf(verse),
    sura: parseInt(verse.fileName, 10),
    suraName: verse.fileName.replace(/[0-9]/g, ""),
    start,
    ending,
    article: hasArticle(ending),
    lead: leadOf(start),
  }
}

// Is this word of the verse one of its last two?
export const isInEnding = (verse, word) => {
  const words = shownText(verse).trim().split(/\s+/)
  return words.slice(-2).some((other) => rootOf(other) === rootOf(word) && bare(other) === bare(word))
}

// What stands before the names more than once, the most frequent first.
export const leadsOf = (verses) => {
  const found = new Map()
  for (const { lead } of verses) {
    if (!lead) continue
    const entry = found.get(lead.key) || { ...lead, count: 0 }
    entry.count++
    found.set(lead.key, entry)
  }
  return [...found.values()].filter(({ count }) => count > 1).sort((a, b) => b.count - a.count)
}

const MIN_VERSES = 3
const MIN_LIFT = 1.5

// Roots that return in these verses more than in the Quran as a whole, without
// the names themselves. Too few verses show nothing but chance.
export const returningRoots = (gate, verses, limit = 12) => {
  if (verses.length < 5) return []
  const total = 6236
  const numbers = verses.map(({ verseNumberToQuran }) => verseNumberToQuran)
  const own = new Set(gate.names.map((name) => rootOf(name)))
  const found = []
  for (const [root, { verses: places }] of rootIndex()) {
    if (own.has(root) || kindOf(root)) continue
    const shared = numbers.filter((number) => places.has(number)).length
    const lift = shared / numbers.length / (places.size / total)
    if (shared >= MIN_VERSES && lift >= MIN_LIFT) {
      found.push({ root, verses: shared, score: shared * Math.log(lift) })
    }
  }
  return found.sort((a, b) => b.score - a.score).slice(0, limit)
}
