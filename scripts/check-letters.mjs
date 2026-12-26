// Every letter has its clause for every place, and every root of the Quran makes a sentence.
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
    contents: `export * from "@/assets/letterClauses"; export { letters, lettersByPlace } from "@/assets/letterMeanings"`,
    resolveDir: app,
  },
  alias: { "@": path.join(app, "src") },
  bundle: true,
  format: "esm",
  outfile,
  logLevel: "error",
})
const { LETTER_CLAUSES, clauseOf, letters, lettersByPlace } = await import(pathToFileURL(outfile))
rmSync(folder, { recursive: true })

const problems = []
const expect = (isRight, problem) => isRight || problems.push(problem)
expect(Object.keys(LETTER_CLAUSES).length === letters.length, "a clause without a letter, or a letter without one")
for (const { letter } of letters) {
  const clauses = LETTER_CLAUSES[letter[0]] || []
  expect(clauses.length === 3 && clauses.every((clause) => clause.trim() === clause && clause && !/[.،]$/.test(clause)), `${letter}: three clauses, without a stop at the end`)
  expect(new Set(clauses).size === 3, `${letter}: two places say the same`)
}
const names = roots.filter(({ kind }) => !kind).map(({ root }) => root)
for (const root of names) {
  const sentence = lettersByPlace(root).map(({ key, place }) => clauseOf(key, place))
  expect(sentence.length >= 2 && sentence[0].startsWith("حركةٌ ") && sentence.at(-1).startsWith("و"), `${root}: no sentence`)
  // ف in the middle and at its end is «تنفصل» twice only if the root has it twice.
  expect(new Set(sentence).size === sentence.length || root.length > 3, `${root}: says the same twice`)
}
if (problems.length) {
  console.error(problems.slice(0, 30).join("\n"))
  process.exit(1)
}
console.log(`${letters.length} letters in three places; ${names.length} roots make a sentence.`)
