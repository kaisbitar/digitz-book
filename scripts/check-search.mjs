// The search must find a word however it is typed, and count it rightly.
// Run: npm run check:search. Reads the text of the API repository beside this one.
import { build } from "esbuild"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const app = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const data = path.join(app, "../digitz-book-express/storage/deliverables")
const read = (name) => JSON.parse(readFileSync(path.join(data, name), "utf8"))
const verses = read("quranModel.json")
const index = read("quranIndexModel.json")
globalThis.TEST_STORE = { allWordsRoots: read("roots.json"), getOneQuranFile: verses }

const folder = mkdtempSync(path.join(tmpdir(), "rusul-search-"))
const outfile = path.join(folder, "search.mjs")
await build({
  stdin: {
    contents: `
      export { searchWord, searchLoosely } from "@/utils/typedSearch"
      export { generatePhraseRegex, generateWholeWordRegex } from "@/utils/wordFilter/regexGenerators"
      export { nearestForm, cleanSearch, withoutMarks } from "@/utils/searchText"
      export { holds, noSuchPlace, placeOf } from "@/utils/looseText"
      export { rootOf } from "@/utils/roots"
      export { matcherOf } from "@/utils/arabicUtils"
      export { isPassage, versesHolding } from "@/utils/passages"
      export { findForm } from "@/utils/chosenForm"
      export { formGroups } from "@/utils/formGroups"`,
    resolveDir: app,
  },
  bundle: true,
  format: "esm",
  outfile,
  logLevel: "error",
  plugins: [
    {
      name: "app",
      setup(on) {
        on.onResolve({ filter: /^@\/stores\// }, () => ({ path: "store", namespace: "test" }))
        on.onLoad({ filter: /.*/, namespace: "test" }, () => ({
          contents: "export const useDataStore = () => globalThis.TEST_STORE; export const useStore = () => ({})",
        }))
        on.onResolve({ filter: /^@\// }, ({ path: name }) =>
          on.resolve(`./src/${name.slice(2)}`, { resolveDir: app, kind: "import-statement" }),
        )
      },
    },
  ],
})
const search = await import(pathToFileURL(outfile))
rmSync(folder, { recursive: true })

const problems = []
const expect = (ok, message) => ok || problems.push(message)
const bare = (word) => word.replace(/[\u064B-\u0652\u0670]/g, "")

// Typed today -> how it stands in the text, without vowels.
const WORDS = {
  الليل: "اليل", الصلاة: "الصلوة", الزكاة: "الزكوة", الحياة: "الحيوة", الربا: "الربوا", الزنا: "الزنى",
  البقرة: "بقرة", العصر: "والعصر", داوود: "داود", شيء: "شي", سيئات: "سيات", الصابئين: "والصبين",
  هداكم: "هديكم", بناها: "بنيها", مناة: "ومنوة", الكتاب: "الكتب", الشيطان: "الشيطن", الرحمان: "الرحمن",
  ابراهيم: "إبرهيم", القيامه: "القيمة", الموءودة: "الموءدة", المستقيمم: "مستقيم", جهنن: "جهنم",
  // Of several spellings the typed one opens, not the first in the Quran.
  رحمة: "رحمة", رحمت: "رحمت", رحمه: "رحمة", جنة: "جنة", كلمة: "كلمة", امرأة: "امرأة", ابنة: "ابنت", علي: "علي", على: "على",
  // A final hamza that the copy has lost.
  ألم: "ألم", الم: "الم", أليم: "أليم", بريء: "بري", النسيء: "النسي", يضيء: "يضي", سيء: "سي", تبرأ: "تبرأ", السيئ: "السيئ",
}
for (const [typed, written] of Object.entries(WORDS)) {
  const { results, near } = search.searchWord(typed, verses)
  const opened = near?.shown ? results.find((item) => item.group === "exact") : results[search.nearestForm(results, typed)]
  expect(opened && bare(opened.word) === written, `${typed}: opens ${opened?.word}, not ${written}`)
}

// A word the text has only with something in front of it opens with all of those: every
// verse that has it so is in what opens. A word that stands there itself opens alone.
const holding = (pattern) => verses.filter(({ verseText }) => verseText.split(" ").some((word) => pattern.test(bare(word)))).length
for (const [typed, pattern] of [
  ["ليل", /^[وف]?(?:ب?ال?يل|بليل|ليلا)$/],
  ["فرقان", /^و?(?:الفرق[ا]?ن|فرقانا)$/],
  ["ميزان", /^و?الميز[ا]?ن$/],
  ["أمانة", /^ال?أم[ا]?نة$/],
  // سرٰجا (25:61) is a line of its own beside it: the list does not know the small alef.
  ["سراج", /^و?سراجا$/],
  ["عدس", /^وعدسها$/], // a root with one form only
  ["رمض", /^رمض[ا]?ن$/],
  ["فلاح", /^(?:و?أول?ئك)?المفلحون$/],
]) {
  const { results, root } = search.searchWord(typed, verses)
  const { item } = search.findForm(results, "", { typed, root })
  const least = holding(pattern)
  if (!item) expect(false, `${typed}: nothing opens`)
  else expect(item.verses.length >= least && least > 0, `${typed}: opens ${item?.word} with ${item?.verses.length} verses, there are ${least}`)
}

// A root typed as it is opens something, also one with a single form. A sample: each search
// walks through the whole Quran. (All of them were tried on 26 December 2026.)
const roots = globalThis.TEST_STORE.allWordsRoots.filter(({ root, kind }) => !kind && root.length > 1)
const single = roots.filter(({ words }) => !words.trim().includes(" "))
for (const { root: own } of [...single.filter((_, i) => i % 12 === 0), ...roots.filter((_, i) => i % 40 === 0)]) {
  const { results, root } = search.searchWord(own, verses)
  if (results.some(({ group }) => group !== "other")) expect(search.findForm(results, "", { typed: own, root }).item?.verses.length, `${own}: nothing opens`)
}

// With تشكيل the picked word opens, not another with the same letters.
for (const typed of ["مَن", "مِن", "قُلْ", "قَلَّ", "رَحْمَةً", "عَلِمَ", "آَمِنُوا"]) {
  const clean = search.cleanSearch(typed)
  const { results } = search.searchWord(clean, verses, { withVowels: true })
  const opened = results[search.nearestForm(results, clean)]
  expect(opened?.word === clean, `${typed} with vowels: opens ${opened?.word}`)
}
// A root that is no word itself opens its own forms, not a word that only looks like it.
for (const typed of ["يسر", "يتم", "نقص", "نشأ"]) {
  const { results } = search.searchWord(typed, verses)
  const at = search.nearestForm(results, typed)
  expect(at < 0 || results[at].group !== "other", `${typed}: opens ${results[at]?.word}, of another root`)
}

const PHRASES = {
  "إبراهيم": 63,
  "يا أيها الناس": 20, "يا أيها الذين آمنوا": 89, "يا موسى": 24, "أقيموا الصلاة": 12, "الليل والنهار": 21,
  "كل شيء": 116, "يمحو الله": 1, "أيها المؤمنون": 1, "التوراة والإنجيل": 8,
}
for (const [typed, count] of Object.entries(PHRASES)) {
  const pattern = search.generatePhraseRegex(typed)
  const found = verses.filter(({ verseText }) => pattern.test(verseText)).length
  expect(found === count, `${typed}: ${found} verses, not ${count}`)
}

const LOOSE = { "ادعوني استجيب لكم": "40:60", "يوم الدين مالك": "1:4", "العسر يسر": "94:5", "كل نفس ذائقه الموتت": "3:185" }
for (const [typed, ref] of Object.entries(LOOSE)) {
  const refs = search.searchLoosely(typed, verses).verses.map((v) => `${parseInt(v.fileName, 10)}:${v.verseIndex}`)
  expect(refs.slice(0, 3).includes(ref), `${typed}: ${refs.slice(0, 3)}, without ${ref}`)
}

const PLACES = { "2:255": "2:255", "٢:٢٥٥": "2:255", "البقره 255": "2:255", "سورة الكهف": "18:", "ال عمران 3": "3:3", "2:999": null, رحم: null }
for (const [typed, ref] of Object.entries(PLACES)) {
  const place = search.placeOf(typed, index)
  const got = place && `${place.sura}:${place.verse ?? ""}`
  expect(got === ref, `${typed}: ${got}, not ${ref}`)
}

for (const [typed, wanted] of [["کتاب", "كتاب"], ["علی", "علي"]]) {
  expect(search.cleanSearch(typed) === wanted, `${typed}: read as ${search.cleanSearch(typed)}`)
}
expect(!search.holds("abc")("عزيز حكيم") && !search.holds("١٩")("عزيز حكيم"), "a filter without letters finds all")
expect(search.holds("")("عزيز حكيم") && search.holds("حكيم")("عزيز حكيم"), "a filter hides what it should show")
expect(search.searchWord("ألم", verses).near === null, "ألم stands in the text, but is said to be missing")
expect(search.searchWord("الموءودة", verses).near === null, "الموءودة is only another spelling of الموءدة")
// Every word with a hamza at its end is found by its own letters.
const withHamza = new Set(verses.flatMap(({ verseText }) => verseText.split(/\s+/)).filter((word) => /..[ءأؤئ]$/.test(bare(word))))
for (const word of withHamza) {
  expect(search.generateWholeWordRegex(bare(word)).test(word), `${bare(word)} does not find ${word}`)
}
// Only the typed word is called the same, not what also counts as it (رَحِمَهُ).
const same = search.searchWord("رحمة", verses).results.filter((item) => item.typed).map((item) => item.word)
expect(same.join() === "رحمة", `called the same as رحمة: ${same}`)
// A long pasted text must not stop the page.
const pasted = verses.slice(2000, 2040).map(({ verseText }) => bare(verseText).split(/\s+/).at(-1)).join(" ") + " ثلاجة سيارة"
const start = performance.now()
search.searchLoosely(pasted, verses)
expect(performance.now() - start < 1500, `a pasted text took ${Math.round(performance.now() - start)} ms`)

// Counted here without the search, word by word.
const inVerses = new Map()
const ofRoot = new Map()
verses.forEach(({ verseText }, at) => {
  for (const word of verseText.split(/\s+/)) {
    const root = search.rootOf(word)
    for (const [map, key] of [[inVerses, bare(word)], [ofRoot, root]]) {
      if (!key) continue
      if (!map.has(key)) map.set(key, new Set())
      map.get(key).add(at)
    }
  }
})
const versesOf = (items) => new Set(items.flatMap((item) => item.verses.map((v) => v.verseNumberToQuran))).size
let checked = 0
const all = [...inVerses.keys()]
for (let i = 0; i < all.length; i += 60) {
  const word = all[i]
  const { results, root } = search.searchWord(word, verses)
  const own = versesOf(results.filter((item) => bare(item.word) === word))
  expect(own === inVerses.get(word).size, `${word}: ${own} verses, not ${inVerses.get(word).size}`)
  if (root) {
    const whole = versesOf(results.filter((item) => item.group !== "other"))
    expect(whole === ofRoot.get(root).size, `root ${root}: ${whole} verses, not ${ofRoot.get(root).size}`)
    const forms = results.filter((item) => item.group !== "other")
    const grouped = search.formGroups(forms, root).flatMap((group) => group.items)
    expect(grouped.length === forms.length, `root ${root}: a form is lost in the groups`)
  }
  checked++
}

// What a word marks in a sura: [sura, word, verses, only as a part of other words].
for (const [sura, word, count, isPart] of [
  [2, "إبراهيم", 12, false], [81, "الموءودة", 1, false], [15, "فأسقيناكموه", 1, false], [2, "الم", 1, false], [15, "الم", 18, true],
  [2, "موسىٰ", 11, false], [2, "الصلاة", 6, false], [2, "رحمة", 2, false], [18, "قل", 6, false], [2, "تلفزيون", 0, true],
]) {
  const inSura = verses.filter(({ fileName }) => parseInt(fileName, 10) === sura)
  const matcher = search.matcherOf(word, inSura)
  const found = inSura.filter(({ verseText }) => matcher.test(verseText)).length
  expect(found === count && matcher.isPart === isPart, `${word} in sura ${sura}: ${found} verses, part ${matcher.isPart}`)
}

// A verse pasted from a printed text is found, though the copy for counting lacks hamzas.
const printed = JSON.parse(readFileSync(path.join(data, "../resources/allVersesWithTashkeel.json"), "utf8"))
printed.forEach((text, at) => {
  if (!search.isPassage(text)) return
  expect(search.versesHolding(text, verses, printed).includes(verses[at]), `pasted, not found: ${verses[at].fileName}:${verses[at].verseIndex}`)
})
const place = (typed) => search.placeOf(typed, index)
for (const [typed, sura, verse] of [["2-255", 2, 255], ["2:255-257", 2, 255], ["18", 18, null], ["٢:٢٥٥", 2, 255], ["2/255", 2, 255]]) {
  expect(place(typed)?.sura === sura && place(typed)?.verse === verse, `place ${typed}: ${JSON.stringify(place(typed))}`)
}
for (const typed of ["114:9", "115:1", "2:0", "الكهف 200", "115", "رحمة", "قل 3"]) expect(!place(typed), `no place, but found: ${typed}`)
for (const typed of ["114:9", "115:1", "2:0", "الكهف 200", "115"]) expect(search.noSuchPlace(typed, index), `no answer for ${typed}`)
for (const typed of ["2:255", "رحمة", "قل 3", "18"]) expect(!search.noSuchPlace(typed, index), `answer for ${typed}`)

if (problems.length) {
  console.error(`Search: ${problems.length} problems\n${problems.join("\n")}`)
  process.exit(1)
}
console.log(`Search: everyday spelling, phrases and places found; ${checked} words counted rightly.`)
