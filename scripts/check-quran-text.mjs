// The Quran text must never change. This compares every file that carries it
// with the fingerprint in quran-text.lock.json.
//
// `--init` writes the lock. Only a person may decide to run it again.
import { createHash } from "node:crypto"
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const app = fileURLToPath(new URL("..", import.meta.url))
const storage = join(app, "..", "digitz-book-express", "storage")
const lockFile = join(app, "quran-text.lock.json")

if (!existsSync(storage)) {
  console.error(`Cannot check: the API data is not at ${storage}`)
  process.exit(1)
}

const files = [
  "resources/allSurasDataRaw.json",
  "resources/allVersesWithTashkeel.json",
  "deliverables/quranModel.json",
  ...readdirSync(join(storage, "deliverables/suras-details"))
    .sort()
    .map((name) => `deliverables/suras-details/${name}`),
]
const current = Object.fromEntries(
  files.map((file) => [
    file,
    createHash("sha256").update(readFileSync(join(storage, file))).digest("hex"),
  ]),
)

if (process.argv.includes("--init")) {
  if (existsSync(lockFile)) {
    console.error("The lock already exists. A person has to remove it first.")
    process.exit(1)
  }
  writeFileSync(lockFile, `${JSON.stringify(current, null, 2)}\n`)
  console.log(`Locked ${files.length} Quran text files.`)
  process.exit(0)
}

const locked = JSON.parse(readFileSync(lockFile, "utf8"))
const changed = [...new Set([...Object.keys(locked), ...files])].filter(
  (file) => locked[file] !== current[file],
)
if (changed.length) {
  console.error("QURAN TEXT FILES CHANGED. Stop and tell the user.")
  changed.forEach((file) => console.error(`  ${file}`))
  process.exit(1)
}
console.log(`Quran text untouched: ${files.length} files match.`)
