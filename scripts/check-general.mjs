// The general context of every sura (src/assets/generalContexts.json) against the text: the
// form, that every named verse and root is there, and that what is quoted in «…» stands in
// the sura letter by letter. Run: npm run check:general
import { build } from "esbuild"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const app = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const storage = path.join(app, "../digitz-book-express/storage")
const read = (file) => JSON.parse(readFileSync(file, "utf8"))
const verses = read(path.join(storage, "deliverables/quranModel.json"))
const full = read(path.join(storage, "resources/allVersesWithTashkeel.json"))
const general = read(path.join(app, "src/assets/generalContexts.json"))
globalThis.TEST_STORE = { allWordsRoots: read(path.join(storage, "deliverables/roots.json")), getOneQuranFile: verses }

// The roots as the app finds them.
const folder = mkdtempSync(path.join(tmpdir(), "rusul-general-"))
const outfile = path.join(folder, "roots.mjs")
await build({
  stdin: { contents: `export { rootOf, kindOf } from "@/utils/roots"`, resolveDir: app },
  bundle: true,
  format: "esm",
  outfile,
  logLevel: "error",
  plugins: [
    {
      name: "test-store",
      setup(build) {
        build.onResolve({ filter: /^@\/stores\/dataStore$/ }, () => ({ path: "store", namespace: "test" }))
        build.onLoad({ filter: /.*/, namespace: "test" }, () => ({ contents: "export const useDataStore = () => globalThis.TEST_STORE" }))
        build.onResolve({ filter: /^@\// }, ({ path: name, kind }) => build.resolve(`./${name.slice(2)}`, { resolveDir: path.join(app, "src"), kind }))
      },
    },
  ],
})
const { rootOf, kindOf } = await import(pathToFileURL(outfile))
rmSync(folder, { recursive: true })

const suras = new Map()
for (const { fileName, verseText, verseNumberToQuran } of verses) {
  const sura = parseInt(fileName, 10)
  if (!suras.has(sura)) suras.set(sura, { text: [], roots: new Set() })
  suras.get(sura).text.push(full[verseNumberToQuran - 1].trim())
  for (const word of verseText.split(/\s+/)) if (rootOf(word) && !kindOf(rootOf(word))) suras.get(sura).roots.add(rootOf(word))
}

const problems = []
const words = (text) => String(text || "").trim().split(/\s+/).filter(Boolean).length
const plain = (text) => text.normalize("NFC").replace(/\s+/g, " ")
for (const [number, { text, roots }] of suras) {
  const own = general[number]
  const expect = (isRight, problem) => isRight || problems.push(`${number}: ${problem}`)
  if (!own) {
    expect(false, "missing")
    continue
  }
  const last = text.length
  expect(Object.keys(own).every((key) => ["title", "about", "open", "close", "roots", "parts"].includes(key)), "an unknown field")
  expect(words(own.title) >= 1 && words(own.title) <= 4, "the title has 1 to 4 words")
  expect(words(own.about) >= 12 && words(own.about) <= 65, "about has 12 to 65 words")
  const near = Math.max(3, Math.min(12, Math.ceil(last / 5)))
  for (const [key, isNear] of [["open", ([, to]) => to <= near], ["close", ([from]) => from > last - near]]) {
    const { verses: range = [], says } = own[key] || {}
    expect(range[0] >= 1 && range[1] >= range[0] && range[1] <= last && isNear(range), `${key}: verses ${range}`)
    expect(words(says) >= 3 && words(says) <= 32, `${key}: up to 32 words`)
  }
  expect(own.roots?.length >= 1 && own.roots.length <= 5 && own.roots.every((root) => roots.has(root)), `roots ${own.roots}`)
  let end = 0
  for (const [from, to, says] of own.parts || []) {
    expect(from > end && to >= from && to <= last, `part ${from}-${to}`)
    expect(words(says) >= 3 && words(says) <= 22, `part ${from}: up to 22 words`)
    end = to
  }
  const all = plain(text.join(" "))
  for (const [, quote] of JSON.stringify(own).matchAll(/«([^»]+)»/g)) expect(all.includes(plain(quote)), `not in the text letter by letter: «${quote}»`)
}
if (Object.keys(general).length !== suras.size) problems.push("not exactly one entry for each sura")
if (problems.length) {
  console.error(problems.join("\n"))
  process.exit(1)
}
const quotes = [...JSON.stringify(general).matchAll(/«/g)].length
console.log(`${suras.size} suras have their general context; ${quotes} quotations stand in the text letter by letter.`)
