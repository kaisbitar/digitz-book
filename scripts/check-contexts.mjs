// Checks src/assets/contexts/*.json against the rules in AGENTS.md.
// Usage: npm run check:contexts
import { readFileSync, existsSync } from "node:fs"

const VERSES = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111,
  110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45,
  83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55,
  78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20,
  56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21,
  11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
]
const root = new URL("../src/assets/", import.meta.url)
const source = readFileSync(new URL("suraContexts.js", root), "utf8")
const themes = new Set(
  [...source.matchAll(/^ {2}(\w+): \{$/gm)].map((match) => match[1]),
)

const problems = []
const used = new Map()
let passages = 0
VERSES.forEach((verses, index) => {
  const name = String(index + 1).padStart(3, "0")
  const file = new URL(`contexts/${name}.json`, root)
  if (!existsSync(file)) return problems.push(`${name}: missing`)

  const rows = JSON.parse(readFileSync(file, "utf8"))
  passages += rows.length
  if (rows[0]?.[0] !== 1) problems.push(`${name}: must start at verse 1`)
  rows.forEach(([from, theme, title, ...extra], i) => {
    const at = `${name}:${from}`
    const previous = rows[i - 1]
    used.set(theme, (used.get(theme) || 0) + 1)
    if (from > verses) problems.push(`${at} is past the last verse (${verses})`)
    if (previous && from <= previous[0]) problems.push(`${at} is out of order`)
    if (previous?.[1] === theme) problems.push(`${at} repeats theme ${theme}`)
    if (!themes.has(theme)) problems.push(`${at} unknown theme ${theme}`)
    const words = title?.trim().split(/\s+/).length || 0
    if (words < 2 || words > 5) problems.push(`${at} title has ${words} words`)
    if (extra.length) problems.push(`${at} has more than [verse, theme, title]`)
  })
})

for (const theme of themes) {
  if (!used.has(theme)) problems.push(`theme ${theme} is never used`)
}

// Mentions: known names, real verses, and no name in the text left out.
const lists = readFileSync(new URL("contextMentions.js", root), "utf8")
const keysOf = (name) => {
  const block = lists.match(new RegExp(`export const ${name} = \\{([\\s\\S]*?)\\n\\}`))?.[1] || ""
  return new Set([...block.matchAll(/^ {2}(\w+): "/gm)].map((match) => match[1]))
}
const [prophets, addressees, speakers] = ["PROPHETS", "ADDRESSEES", "SPEAKERS"].map(keysOf)
const readMentions = (name) => JSON.parse(readFileSync(new URL(`mentions/${name}.json`, root), "utf8"))
const versesIn = (list, at) => {
  const verses = new Set()
  for (const item of list.split(" ")) {
    const [, sura, from, to = from] = item.match(/^(\d+):(\d+)(?:-(\d+))?$/) || []
    if (!sura || +to < +from || +from < 1 || !(+to <= VERSES[sura - 1])) {
      problems.push(`${at}: bad verses "${item}"`)
      continue
    }
    for (let verse = +from; verse <= +to; verse++) {
      if (verses.has(`${sura}:${verse}`)) problems.push(`${at}: ${sura}:${verse} is listed twice`)
      verses.add(`${sura}:${verse}`)
    }
  }
  return verses
}
const mentioned = {}
for (const name of ["prophets", "peoples"]) {
  for (const [key, list] of Object.entries(readMentions(name))) {
    if (!prophets.has(key)) problems.push(`${name}: unknown prophet ${key}`)
    mentioned[key] = new Set([...(mentioned[key] || []), ...versesIn(list, `${name} ${key}`)])
  }
}
for (const [call, list] of Object.entries(readMentions("addressees"))) {
  const [to, by] = call.split("<")
  if (!addressees.has(to)) problems.push(`addressees: unknown ${to}`)
  if (!speakers.has(by)) problems.push(`addressees: unknown speaker ${by}`)
  versesIn(list, `addressees ${call}`)
}
for (const key of prophets) if (!mentioned[key]) problems.push(`prophet ${key} has no verses`)

// The names as the text spells them, without marks. هود, صالح and يحيى are also
// ordinary words, so those three are not searched.
const NAMES = {
  adam: "ادم", idris: "ادريس", nuh: "نوحا?", ibrahim: "ابره(?:ي)?م", lut: "لوطا?",
  ismail: "اسمعيل", ishaq: "اسحق", yaqub: "يعقوب", yusuf: "يوسف", ayyub: "ايوب",
  shuaib: "شعيبا?", musa: "موسي", harun: "هرون", dhulkifl: "الكفل", dawud: "داود",
  sulayman: "سليمن", ilyas: "الياس|ياسين", alyasa: "اليسع", yunus: "يونس",
  zakariya: "زكريا", isa: "عيسي|المسيح", muhammad: "محمد|احمد",
}
// بني آدم means humankind, and the هارون of 19:28 may be another man.
const NOT_THE_PROPHET = new Set(
  ["adam 7:26", "adam 7:31", "adam 7:35", "adam 7:172", "adam 17:70", "adam 36:60", "harun 19:28"],
)
const text = new URL("../../digitz-book-express/storage/deliverables/quranModel.json", import.meta.url)
if (existsSync(text)) {
  // A temporary copy to search in. The text itself is never changed.
  const bare = (word) =>
    word
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
  const patterns = Object.entries(NAMES).map(([key, name]) => [
    key,
    new RegExp(`^[وف]?(?:ب|ل|يا?)?(?:${name})$`),
  ])
  for (const { fileName, verseIndex, verseText } of JSON.parse(readFileSync(text, "utf8"))) {
    const at = `${parseInt(fileName)}:${verseIndex}`
    const words = verseText.split(/\s+/).map(bare)
    for (const [key, pattern] of patterns) {
      if (!words.some((word) => pattern.test(word))) continue
      if (mentioned[key]?.has(at) || NOT_THE_PROPHET.has(`${key} ${at}`)) continue
      problems.push(`${at} names ${key}, but he is not listed there`)
    }
  }
} else {
  console.log("Names were not compared with the text: digitz-book-express is not here.")
}

console.log(`${passages} passages, ${themes.size} themes, ${prophets.size} prophets`)
if (problems.length) {
  console.error(problems.join("\n"))
  process.exit(1)
}
console.log("All 114 suras are covered.")
