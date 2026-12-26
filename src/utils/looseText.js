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

// A place in the Quran: "2:255", "البقرة 255", "سورة الكهف" or only "الكهف".
// `index` is the list of suras. { sura, verse, name, sure } or null; not `sure`
// when it is only a name that can be a searched word as well.
export const placeOf = (typed, index) => {
  if (!index?.length) return null
  const text = toLatinDigits(String(typed || "")).trim()
  const match = /^(سور[ةه]\s+)?(.*?)[\s:،,.\-–]*(?:[آا]ي[ةه]\s*)?(\d+)?$/.exec(text)
  if (!match) return null
  const [, label, middle, last] = match
  const name = middle.trim()

  let sura = null
  let verse = last ? Number(last) : null
  if (/^\d+$/.test(name)) sura = index[Number(name)]
  else if (name) sura = index.find((item, at) => at > 0 && nameKey(item.suraName) === nameKey(name))
  else if (label && verse) [sura, verse] = [index[verse], null]
  if (!sura || Number(sura.suraNumber) < 1) return null
  if (verse !== null && (verse < 1 || verse > sura.numberOfVerses)) return null
  return {
    sura: Number(sura.suraNumber),
    verse,
    name: sura.suraName,
    sure: !!label || verse !== null || /\d/.test(name),
  }
}
