// Checks src/assets/gates.json against the Quran text: every listed verse ends
// with its two names, and no verse that does is left out.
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

if (problems.length) {
  console.error(problems.join("\n"))
  process.exit(1)
}
const count = gates.reduce((sum, gate) => sum + gate.verses.split(" ").length, 0)
console.log(`${gates.length} gates in ${count} verses, all found in the text.`)
