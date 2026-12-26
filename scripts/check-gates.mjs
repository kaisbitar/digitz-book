// Checks the gates against the Quran text.
//   gates.json      every listed verse ends with its two names, and none is left out
//   gateStudy.json  every verse is described, the numbers of its words are right, each
//                   pattern belongs to verses of its gate, and what is quoted stands
//                   in the text letter by letter
// Usage: npm run check:gates
import { existsSync, readFileSync } from "node:fs"

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"))
const textFile = "../../digitz-book-express/storage/resources/allVersesWithTashkeel.json"
const placesFile = "../../digitz-book-express/storage/deliverables/quranModel.json"
if (!existsSync(new URL(textFile, import.meta.url))) {
  console.error("The Quran text is not here: it is read from ../digitz-book-express.")
  process.exit(1)
}

// For comparing only. The text writes many long alefs as a mark (القهّٰر), so an
// alef inside a word is left out on both sides.
const plain = (word) =>
  word
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/(?!^)ا/g, "")
// The forms a name takes: with ال or لل, after و ف ب ل. The final alef of
// رحيمًا is already gone.
const isName = (word, name) =>
  new RegExp(`^[وفب]?(?:ال|لل|ل)?${plain(name)}$`).test(plain(word))

const problems = []
const { gates, others } = read("../src/assets/gates.json")
const text = read(textFile)
const verses = new Map(
  read(placesFile).map((v) => [
    `${parseInt(v.fileName, 10)}:${v.verseIndex}`,
    text[v.verseNumberToQuran - 1].trim().split(/\s+/).slice(-2),
  ]),
)
const endsWith = (ref, names) => {
  const words = verses.get(ref) || []
  return words.length === 2 && words.every((word, i) => isName(word, names[i]))
}
// Other words with the same letters: خلق (36:79), فتح (sura 48), خُلُق (68:4).
const NOT_A_GATE = new Set(["36:79", "48:1", "48:18", "48:27", "68:4"])

const listed = new Set()
for (const { names, verses: list } of [...gates, ...others]) {
  for (const ref of list.split(" ")) {
    if (listed.has(ref)) problems.push(`${ref} is listed twice`)
    listed.add(ref)
    if (!endsWith(ref, names)) problems.push(`${ref} does not end with ${names.join(" ")}`)
  }
}
const known = [...new Set([...gates, ...others].flatMap(({ names }) => names))]
for (const [ref, words] of verses) {
  if (listed.has(ref) || NOT_A_GATE.has(ref) || words.length < 2) continue
  const names = words.map((word) => known.find((name) => isName(word, name)))
  if (names[0] && names[1]) problems.push(`${ref} ends with ${names.join(" ")} and is not listed`)
}

// ---- The first reading (gateStudy.json) ----
const study = read("../src/assets/gateStudy.json")
const full = new Map(
  read(placesFile).map((v) => [`${parseInt(v.fileName, 10)}:${v.verseIndex}`, text[v.verseNumberToQuran - 1].trim()]),
)
const wordsOf = (ref) => full.get(ref)?.split(/\s+/) || []
const refsOf = (item) => item.verses.split(" ")

// A quotation with vowels must stand in the text, in one of the verses. The order of
// the marks on one letter can differ in the file, so both are compared in one order.
const inOrder = (string) => string.normalize("NFC")
const wholeText = inOrder([...full.values()].join(" "))
const checkQuotes = (where, string) => {
  for (const [, quote] of string.matchAll(/«([^»]+)»/g)) {
    if (!/[\u064B-\u0652]/.test(quote)) continue
    for (const piece of quote.split(/\s*(?:…|\.\.\.)\s*/).filter(Boolean)) {
      if (!wholeText.includes(inOrder(piece.trim()))) problems.push(`${where}: «${piece}» does not stand in the text`)
    }
  }
}
const checkArabic = (where, string) => {
  if (!string?.trim()) problems.push(`${where} is empty`)
  else checkQuotes(where, string)
}

for (const item of gates) {
  for (const ref of refsOf(item)) {
    const note = study.verses[ref]
    const names = wordsOf(ref).length - 1
    if (!note) {
      problems.push(`${ref} is not described in gateStudy.json`)
      continue
    }
    checkArabic(`${ref} about`, note.about)
    if (note.open) checkQuotes(`${ref} open`, note.open)
    // Counted from 1. The closing may begin with the names themselves (1:3).
    if (!(note.close >= 1 && note.close <= names)) problems.push(`${ref}: the closing begins at word ${note.close}`)
    if (note.lead && !(note.lead >= 1 && note.lead < note.close)) problems.push(`${ref}: what leads in begins at word ${note.lead}`)
    if (note.close > 1 && !note.lead) problems.push(`${ref}: nothing leads into the closing`)
  }

  const key = item.names.join("-")
  const entry = study.gates[key]
  if (!entry) {
    problems.push(`${key} has no entry in gateStudy.json`)
    continue
  }
  checkArabic(`${key} about`, entry.about)
  const own = new Set(refsOf(item))
  const shown = new Set()
  for (const { title, note, places } of entry.threads) {
    checkArabic(`${key}, a title`, title)
    checkArabic(`${key}, ${title}`, note)
    const seen = new Set()
    for (const place of places.split(" ")) {
      const [, ref, from, to] = /^(\d+:\d+):(\d+)-(\d+)$/.exec(place) || []
      if (!own.has(ref)) problems.push(`${key}, ${title}: ${place} is no verse of this gate`)
      else if (!(from >= 1 && Number(from) <= Number(to) && to <= wordsOf(ref).length)) {
        problems.push(`${key}, ${title}: ${place} is outside its verse`)
      }
      if (seen.has(ref)) problems.push(`${key}, ${title}: ${ref} stands there twice`)
      seen.add(ref)
      shown.add(ref)
    }
  }
  if (own.size > 1) for (const ref of own) if (!shown.has(ref)) problems.push(`${key}: ${ref} is in none of the patterns`)
  for (const ask of entry.asks) {
    checkArabic(`${key}, a question`, ask.text)
    for (const ref of ask.refs.split(" ")) if (!full.has(ref)) problems.push(`${key}, a question: ${ref} does not exist`)
  }
}
for (const key of Object.keys(study.gates)) {
  if (!gates.some(({ names }) => names.join("-") === key)) problems.push(`gateStudy.json: ${key} is no gate`)
}

if (problems.length) {
  console.error(problems.join("\n"))
  process.exit(1)
}
const count = gates.reduce((sum, gate) => sum + gate.verses.split(" ").length, 0)
const patterns = Object.values(study.gates).reduce((sum, { threads }) => sum + threads.length, 0)
console.log(`${gates.length} gates in ${count} verses, all found in the text; ${patterns} patterns, all in their verses.`)
