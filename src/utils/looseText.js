// For the small filters: does a name, a title or a word hold what was typed, in
// everyday spelling and with its words in any order?
import { generatePhraseRegex } from "@/utils/wordFilter/regexGenerators"
import { spelledPlainly } from "@/utils/nearWords"
import { cleanSearch, withoutMarks } from "@/utils/searchText"

export const holds = (typed) => {
  const words = withoutMarks(cleanSearch(typed)).split(" ").filter(Boolean)
  // Typed, but nothing in it is an Arabic letter: nothing holds it.
  if (!words.length) return () => !String(typed ?? "").trim()
  const tests = words.map((word) => {
    const pattern = generatePhraseRegex(word)
    const plain = spelledPlainly(word)
    return (text) => pattern.test(text) || (plain && spelledPlainly(text).includes(plain))
  })
  return (text) => tests.every((test) => test(String(text ?? "")))
}

export const toLatinDigits = (text) =>
  text.replace(/[٠-٩]/g, (digit) => "٠١٢٣٤٥٦٧٨٩".indexOf(digit))
const nameKey = (name) => spelledPlainly(name).replace(/\s+/g, " ").trim().replace(/^ال/, "")

// Other names by which readers know a sura, and letters written as they are read.
const ALSO = {
  "براءة": 9, "بني إسرائيل": 17, "طاها": 20, "المؤمن": 40, "حم السجدة": 41, "الملائكة": 35, "ياسين": 36, "صاد": 38,
  "القتال": 47, "قاف": 50, "الدهر": 76, "عم": 78, "التطفيف": 83, "الانشراح": 94, "ألم نشرح": 94, "اقرأ": 96,
  "البراءة": 9, "اللهب": 111, "تبت": 111, "التوحيد": 112, "نون": 68,
}
const alsoKnown = new Map(Object.entries(ALSO).map(([name, number]) => [nameKey(name), number]))

const PLACE = /^(سور[ةه]\s+)?(.*?)[\s:،,.\/\-–]*(?:[آا]ي[ةه]\s*)?(\d+)?$/
// What was typed as a place: { sura, verse, name, label } with `sura` from the list, or null.
const readPlace = (typed, index, isSuraMeant) => {
  if (!index?.length) return null
  const text = toLatinDigits(String(typed || ""))
    .trim()
    // 2:255-257 opens at its first verse.
    .replace(/^(.*[^\d\s].*?\d+)\s*[-–]\s*\d+$/, (all, start) => (/\d\D+\d|[ء-ي]\D*\d/.test(start) ? start : all))
  // Only a number: the sura.
  if (/^\d+$/.test(text)) return { number: Number(text), sura: index[Number(text)], verse: null, isSure: true }
  const match = PLACE.exec(text)
  if (!match) return null
  const [, label, middle, last] = match
  const name = middle.trim()
  const verse = last ? Number(last) : null
  if (/^\d+$/.test(name)) return { number: Number(name), sura: index[Number(name)], verse, isSure: true }
  if (!name) return label && verse ? { number: verse, sura: index[verse], verse: null, isSure: true } : null
  const sura =
    index.find((item, at) => at > 0 && nameKey(item.suraName) === nameKey(name)) ||
    // Only where a sura is meant: عم and اقرأ are searched as words, too.
    ((label || verse || isSuraMeant) && index[alsoKnown.get(nameKey(name))])
  return sura ? { number: Number(sura.suraNumber), sura, verse, isSure: !!label || verse !== null } : null
}
const isSura = ({ number, sura }) => !!sura && number >= 1
const isVerse = ({ sura, verse }) => verse === null || (verse >= 1 && verse <= sura.numberOfVerses)

// A place in the Quran: "2:255", "البقرة 255", "سورة الكهف", "18" or only "الكهف".
// `index` is the list of suras. { sura, verse, name, sure } or null; not `sure`
// when it is only a name that can be a searched word as well.
export const placeOf = (typed, index, { isSuraMeant = false } = {}) => {
  const found = readPlace(typed, index, isSuraMeant)
  if (!found || !isSura(found) || !isVerse(found)) return null
  return { sura: found.number, verse: found.verse, name: found.sura.suraName, sure: found.isSure }
}

// Typed as a place, but the Quran has none there: { suras } when there is no such sura,
// { name, sura, verses } when the sura has not so many verses.
export const noSuchPlace = (typed, index) => {
  const found = readPlace(typed, index, false)
  if (!found) return null
  if (!isSura(found)) return { suras: index.length - 1 }
  return isVerse(found) ? null : { name: found.sura.suraName, sura: found.number, verses: found.sura.numberOfVerses }
}
