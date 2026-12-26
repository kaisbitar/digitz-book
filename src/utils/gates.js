// Bawabat (بوابات): verses that end with two names of Allah side by side.
//   gates.json      which verses; checked against the text by `npm run check:gates`
//   gateStudy.json  what a reader found in them: where the closing of each verse
//                   begins, where the verse stands, what the verses of a gate share
// Both hold verse and word numbers. The words always come from the Quran data.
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

// Is this word of the verse one of its last two?
export const isInEnding = (verse, word) => {
  const words = shownText(verse).trim().split(/\s+/)
  return words.slice(-2).some((other) => rootOf(other) === rootOf(word) && bare(other) === bare(word))
}

// ---- One verse of a gate ----

// "2:173:14-23" → { ref: "2:173", from: 13, to: 22 }, counted from 0 as the words are.
export const readPlace = (text) => {
  const [, ref, from, to] = /^(\d+:\d+):(\d+)-(\d+)$/.exec(text)
  return { ref, from: from - 1, to: to - 1 }
}

// العليم, not عليم.
const hasArticle = (word) => /^[وفبك]?(?:[اٱ]ل|لل)/.test(bare(word))

// How the two names are said: the kinds of closing, by what stands before them. Every
// verse has one. `said` in gateStudy.json tells who is meant: "to" Him, or "by" Himself.
export const FORMS = {
  inna: "تأكيدٌ بـ«إنّ»",
  wallah: "اسم الله ثم الاسمان",
  huwa: "«هو» ثم الاسمان",
  kana: "«كان الله» ثم الاسمان",
  know: "دعوةٌ إلى العلم: «اعلموا»",
  to: "دعاء: يُنادى بهما",
  by: "يقولهما الله عن نفسه",
  within: "وصفٌ في وسط الكلام",
}
const formOf = (opening, said) => {
  if (said) return said
  const text = bare(opening).trim()
  if (/^[وف]?[اي]علم/.test(text)) return "know"
  if (/بسم الله$/.test(text)) return "within"
  if (/(?:^|\s)[وف]?[إأ]ن(?:ه|\s|$)/.test(text)) return "inna"
  if (/كان الله$/.test(text)) return "kana"
  if (/^والله(?: هو)?$/.test(text)) return "wallah"
  if (/(?:^|\s)[وف]?هو(?: الله)?$/.test(text)) return "huwa"
  return "within"
}

// The verse, ready to show. `note` is its entry in gateStudy.json. The words with what
// stands between them are the text, unchanged: joined again they are the verse.
// A verse that is no gate (isGate false) has no closing to show.
export const readVerse = (verse, note = {}, isGate = true) => {
  const words = shownText(verse).match(/\S+\s*/g) || []
  const names = isGate ? words.length - 2 : words.length
  const close = note.close ? note.close - 1 : names
  const lead = note.lead ? note.lead - 1 : close
  const opening = words.slice(close, names).join("").trim()
  return {
    ...verse,
    ref: refOf(verse),
    sura: parseInt(verse.fileName, 10),
    suraName: verse.fileName.replace(/[0-9]/g, ""),
    words,
    // Where the parts begin: what leads to the closing, the closing, its two names.
    lead,
    close,
    names,
    note,
    article: hasArticle(words[words.length - 1] || ""),
    opening,
    form: formOf(opening, note.said),
    roots: words.map((word) => rootOf(word.trim())),
  }
}

// The verse in pieces for the screen: [{ text, kind }]. `isMarked(word, at)` adds a mark.
export const piecesOf = (verse, isMarked) => {
  const pieces = []
  verse.words.forEach((word, at) => {
    const part =
      at >= verse.names ? "names" : at >= verse.close ? "closing" : at >= verse.lead ? "lead" : ""
    const kind = isMarked?.(word.trim(), at) ? `${part} marked`.trim() : part
    const last = pieces[pieces.length - 1]
    if (last?.kind === kind) last.text += word
    else pieces.push({ text: word, kind })
  })
  return pieces
}

// ---- What the verses of a gate share ----

const count = (map, key) => map.set(key, (map.get(key) || 0) + 1)
const byCount = (map) => [...map].sort((a, b) => b[1] - a[1])

// The kinds of closing in these verses, each with its words as they stand there.
export const formsOf = (verses) =>
  Object.keys(FORMS)
    .map((key) => {
      const own = verses.filter(({ form }) => form === key)
      const openings = new Map()
      for (const { opening } of own) if (opening) count(openings, opening)
      return { key, count: own.length, openings: byCount(openings) }
    })
    .filter((form) => form.count)
    .sort((a, b) => b.count - a.count)

const TOTAL = 6236

// The roots of these verses, without the two names at their end:
//   echoes  the roots of the names themselves: قد سمع الله … سميعٌ بصيرٌ
//   back    roots that return here more than in the Quran as a whole
//   all     every root, the most frequent first
export const rootsOf = (gate, verses) => {
  const own = gate.names.map((name) => rootOf(name))
  const found = new Map()
  for (const { roots, names } of verses) {
    for (const root of new Set(roots.slice(0, names))) if (root && !kindOf(root)) count(found, root)
  }
  const all = byCount(found).map(([root, shared]) => {
    const inQuran = rootIndex().get(root)?.verses.size || 1
    const lift = shared / verses.length / (inQuran / TOTAL)
    return { root, count: shared, inQuran, lift, score: shared * Math.log(lift) }
  })
  // Two verses can share a root by chance; in a small gate that is all there is.
  const least = verses.length < 8 ? 2 : 3
  return {
    echoes: own.flatMap((root, at) => {
      const entry = all.find((item) => item.root === root)
      return entry ? [{ ...entry, name: gate.names[at] }] : []
    }),
    back: all
      .filter((item) => !own.includes(item.root) && item.count >= least && item.lift >= 1.5)
      .sort((a, b) => b.score - a.score),
    all,
  }
}
