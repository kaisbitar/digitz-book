// Lists the words where the copy made for counting (quranModel.json, the one on
// screen) differs from the full text (allVersesWithTashkeel.json). It only READS
// both files. The list is for people; no text file is ever corrected from it.
// Usage: node scripts/list-text-differences.mjs > docs/TEXT-DIFFERENCES.md
import { readFileSync } from "node:fs"

const read = (name) => JSON.parse(readFileSync(new URL(`../../digitz-book-express/storage/${name}`, import.meta.url), "utf8"))
const copy = read("deliverables/quranModel.json")
const full = read("resources/allVersesWithTashkeel.json")

// Two ways of writing the same: آ for ءا, and ي for ى under a small alef.
// Used to compare only, never shown.
const oneWay = (word) =>
  word.replace(/آَ/g, "ءَا").replace(/آً/g, "ءًا").replace(/آ/g, "ءا").replace(/ي\u0670/g, "ى\u0670")
const hamzas = (word) => (word.match(/[ءأإؤئآ]/g) || []).length

const groups = { hamza: new Map(), marks: new Map() }
const words = { hamza: 0, marks: 0, writing: 0 }
const verses = { hamza: new Set(), marks: new Set() }
copy.forEach((verse, i) => {
  const ref = `${Number(verse.fileName.slice(0, 3))}:${verse.verseIndex}`
  const shown = verse.verseText.split(/\s+/)
  const whole = full[i].split(/\s+/)
  if (shown.length !== whole.length) throw new Error(`${ref}: the two files have a different number of words`)
  shown.forEach((word, n) => {
    if (word === whole[n]) return
    if (oneWay(word) === whole[n]) return void words.writing++
    const kind = hamzas(word) < hamzas(whole[n]) ? "hamza" : "marks"
    const key = `${word}|${whole[n]}`
    if (!groups[kind].has(key)) groups[kind].set(key, [])
    groups[kind].get(key).push(`${ref} (${n + 1})`)
    words[kind]++
    verses[kind].add(ref)
  })
})

const table = (kind) =>
  [
    "| On screen now | Full text | Times | Verse (word number in the verse) |",
    "| --- | --- | --- | --- |",
    ...[...groups[kind]]
      .sort((a, b) => b[1].length - a[1].length)
      .map(([key, refs]) => `| ${key.split("|").join(" | ")} | ${refs.length} | ${refs.join(", ")} |`),
  ].join("\n")

console.log(`# Words that differ between our two text files

**A list to read, not a correction. No text file was changed, and none may be corrected by hand.**

The app shows \`storage/deliverables/quranModel.json\`, a copy that a script once made for counting letters. The full text is \`storage/resources/allVersesWithTashkeel.json\`. Both are in the API repository. This list compares them word by word, all ${copy.length} verses.

| What | Words | Verses |
| --- | --- | --- |
| 1. A hamza is missing in the copy | ${words.hamza} | ${verses.hamza.size} |
| 2. Vowel marks sit on the wrong letter, or in the wrong order | ${words.marks} | ${verses.marks.size} |
| Not listed: only another way of writing (آ for ءا, ي for ى under a small alef) | ${words.writing} | |

**What this does not show:** whether the full text itself is right in every word. Our script found none of these faults in it, but it was not compared with a printed mushaf. A person should do that, or compare it with a trusted digital edition.

**Suggestion:** show the full text everywhere and keep the copy for counting. Then all words below appear correctly, and no file is touched. To be decided by Husam and Kais.

Made by \`node scripts/list-text-differences.mjs\`, which only reads.

## 1. A hamza is missing

${table("hamza")}

## 2. Marks on the wrong letter or in the wrong order

${table("marks")}`)
