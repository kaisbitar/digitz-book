// Every letter has its words, its drawing for every place and its breath, and every root of the
// Quran can be shown.
// Run: npm run check:letters. Reads the roots of the API repository beside this one.
import { build } from "esbuild"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const app = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const roots = JSON.parse(readFileSync(path.join(app, "../digitz-book-express/storage/deliverables/roots.json"), "utf8"))
const folder = mkdtempSync(path.join(tmpdir(), "rusul-letters-"))
const outfile = path.join(folder, "letters.mjs")
await build({
  stdin: {
    contents: `
      export { drawingOf, DRAWN_LETTERS, rootDrawing } from "@/utils/letterDrawing"
      export { clauseOf, LETTER_CLAUSES } from "@/assets/letterClauses"
      export { letters, lettersByPlace } from "@/assets/letterMeanings"
      export { LETTER_POSITIONS } from "@/assets/letterPositions"
      export { LETTER_SOUNDS } from "@/assets/letterSounds"`,
    resolveDir: app,
  },
  alias: { "@": path.join(app, "src") },
  bundle: true,
  format: "esm",
  outfile,
  logLevel: "error",
})
const { DRAWN_LETTERS, LETTER_CLAUSES, LETTER_POSITIONS, LETTER_SOUNDS, clauseOf, drawingOf, letters, lettersByPlace, rootDrawing } = await import(pathToFileURL(outfile))
rmSync(folder, { recursive: true })

const problems = []
const expect = (isRight, problem) => isRight || problems.push(problem)
const same = (one, other) => [...one].sort().join() === [...other].sort().join()
const keys = letters.map(({ letter }) => letter[0])
for (const [name, list] of Object.entries({ drawing: DRAWN_LETTERS, words: Object.keys(LETTER_POSITIONS), clauses: Object.keys(LETTER_CLAUSES), breath: Object.keys(LETTER_SOUNDS) }))
  expect(same(keys, list), `${name}: a letter too many or too few`)

// The numbers of a drawing: all of them inside its box.
const inside = ({ width, height, marks, end }) => {
  const points = marks.flatMap((mark) => (mark.d ? mark.d.slice(1).split("L").map((point) => point.split(",").map(Number)) : [[mark.cx - mark.r, mark.cy - mark.r], [mark.cx + mark.r, mark.cy + mark.r]]))
  return [...points, [end.x, end.y]].every(([x, y]) => x >= 0 && x <= width && y >= 0 && y <= height)
}
for (const place of [0, 1, 2]) {
  const seen = new Map()
  for (const key of keys) {
    expect(LETTER_POSITIONS[key]?.[place]?.trim(), `${key}: no words for place ${place + 1}`)
    const drawing = drawingOf(key, place)
    expect(drawing && inside(drawing), `${key}: leaves its room in place ${place + 1}`)
    const look = JSON.stringify(drawing)
    expect(!seen.has(look), `${key} looks like ${seen.get(look)}`)
    seen.set(look, key)
  }
}
// Where our words change most with the place, the drawing does too.
for (const key of "دحكلمنشسطعغزبذ") expect(JSON.stringify(drawingOf(key, 0)) !== JSON.stringify(drawingOf(key, 2)), `${key}: the same first and last`)
for (const { letter } of letters) expect(LETTER_SOUNDS[letter[0]]?.where && LETTER_SOUNDS[letter[0]].air, `${letter}: no breath`)

const names = roots.filter(({ kind }) => !kind).map(({ root }) => root)
for (const root of names) {
  const list = lettersByPlace(root)
  const sentence = list.map(({ key, place }) => clauseOf(key, place))
  expect(sentence[0].startsWith("حركةٌ ") && sentence.at(-1).startsWith("و") && sentence.every((clause) => !/[.،]$/.test(clause)), `${root}: no sentence`)
  // One line: each letter begins where the one before it ends.
  const whole = rootDrawing(list)
  expect(whole && inside(whole) && whole.starts.slice(1).every(([, y]) => y === whole.height / 2), `${root}: the letters are not joined`)
  expect(list.length >= 2 && list[0].place === 0 && list.at(-1).place === 2 && list.every(({ key, place, text }) => text && drawingOf(key, place)), `${root}: cannot be shown`)
}
// Words without a root are drawn by the place in the word; a letter alone in all three places.
const others = roots.filter(({ kind }) => kind).map(({ root }) => root)
for (const word of others) {
  const list = lettersByPlace(word)
  expect(list.length >= 2 && list.every(({ key, place, text }) => text && clauseOf(key, place) && drawingOf(key, place)), `${word}: cannot be shown`)
}
expect(lettersByPlace("ص").map(({ place }) => place).join() === "0,1,2", "ص: not in its three places")
if (problems.length) {
  console.error(problems.slice(0, 30).join("\n"))
  process.exit(1)
}
console.log(`${letters.length} letters drawn in three places, with their breath; ${names.length} roots and ${others.length} other words drawn and said as a whole.`)
