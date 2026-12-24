// The forms of one root, those that differ only by what stands in front of them
// (و، ف، ب، ل، ك، ال) or by a closing alef put together: ورحمة، برحمة and رحمة are
// one line in the list, and can be opened. All of one root, so nothing foreign
// gets in. It only orders the list; no form is dropped or changed.
import { withoutMarks } from "@/utils/searchText"

const bare = (word) => withoutMarks(word)

// The word, and what is left as its front letters are taken away one by one. A
// letter of the root itself stays: the و of وعد, the ب of بصر.
const stems = (word, root) => {
  const all = [bare(word)]
  const step = (pattern) => {
    const last = all.at(-1)
    const rest = last.replace(pattern, "")
    if (rest === last || rest.length < 3) return
    const isOfRoot = last.length - rest.length === 1 && last[0] === root[0] && rest.includes(root[1]) && !rest.includes(root[0])
    if (!isOfRoot) all.push(rest)
  }
  step(/^[أء](?=[وف]?ال)/)
  step(/^[وف]/)
  step(/^لل/)
  step(/^[بلك](?=.)/)
  step(/^(?:ال|ل(?=ل))/)
  // رحيما is رحيم; but not كتبوا, وعدها, كتبنا or لباسهما.
  if (!/(?:[وهنى]|[هكت]م)ا$/.test(all.at(-1))) step(/ا$/)
  return all
}

// [{ key, items }] in the order of the first form of each.
export const formGroups = (items, root = "") => {
  if (!root) return items.map((item) => ({ key: item.word, items: [item] }))
  const stemsOf = new Map(items.map((item) => [item, stems(item.word, root)]))
  const shared = new Map()
  for (const list of stemsOf.values()) {
    for (const stem of new Set(list)) shared.set(stem, (shared.get(stem) || 0) + 1)
  }
  const groups = new Map()
  for (const item of items) {
    // The shortest stem that another form has too.
    const key = stemsOf.get(item).filter((stem) => shared.get(stem) > 1).at(-1) || bare(item.word)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(item)
  }
  return [...groups].map(([key, own]) => ({
    // A word that stands in the text: the bare form, or else the most frequent.
    key: (
      own.find(({ word }) => bare(word) === key) ||
      own.reduce((best, item) => (item.verses.length > best.verses.length ? item : best))
    ).word,
    items: own,
  }))
}

// The forms of a group as one choice, its verses in the order of the Quran.
export const wholeGroup = ({ key, items }) => {
  const verses = new Map()
  for (const { verses: own = [] } of items) {
    for (const verse of own) verses.set(Number(verse.verseNumberToQuran), verse)
  }
  return {
    word: key,
    isGroup: true,
    marked: items.map(({ word }) => word),
    count: items.reduce((sum, { count = 0 }) => sum + count, 0),
    suras: [...new Set(items.flatMap(({ suras = [] }) => suras))],
    verses: [...verses].sort(([a], [b]) => a - b).map(([, verse]) => verse),
  }
}
