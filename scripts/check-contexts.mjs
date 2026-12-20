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
  rows.forEach(([from, theme, title], i) => {
    const at = `${name}:${from}`
    const previous = rows[i - 1]
    used.set(theme, (used.get(theme) || 0) + 1)
    if (from > verses) problems.push(`${at} is past the last verse (${verses})`)
    if (previous && from <= previous[0]) problems.push(`${at} is out of order`)
    if (previous?.[1] === theme) problems.push(`${at} repeats theme ${theme}`)
    if (!themes.has(theme)) problems.push(`${at} unknown theme ${theme}`)
    const words = title?.trim().split(/\s+/).length || 0
    if (words < 2 || words > 5) problems.push(`${at} title has ${words} words`)
  })
})

for (const theme of themes) {
  if (!used.has(theme)) problems.push(`theme ${theme} is never used`)
}
console.log(`${passages} passages, ${themes.size} themes`)
if (problems.length) {
  console.error(problems.join("\n"))
  process.exit(1)
}
console.log("All 114 suras are covered.")
