// Which root a word of the Quran belongs to. The list comes from the API
// (roots.json, checked there by `npm run check:roots`):
//   words  each spelling without vowels, under one root only;
//   forms  vowelled words that belong elsewhere: قَلَّ is قلل, but قل means قول;
//   kind   what is not a root: "particle", "name" or "letters" (الم).
// A word from the text goes by its vowels, a typed one by its likeliest root.
import { useDataStore } from "@/stores/dataStore"
import { FRONT } from "@/utils/searchText"
import {
  generatePrefixedWordRegex,
  generateWholeWordRegex,
} from "@/utils/wordFilter/regexGenerators"

const VOWELS = /[\u064B-\u0652\u0670]/g
const bare = (word) => String(word || "").replace(VOWELS, "")
// The marks of a letter can be stored in more than one order.
const ordered = (word) => word.normalize("NFC")

// The Quran text writes many long alefs as a dagger-alef mark, so the stored
// spellings have no alef letter inside the word (e.g. "بأمولهم"). This folds a
// typed spelling ("بأموالهم", "بامولهم") onto the stored one.
const loosely = (word) =>
  word
    .replace(/[\u064B-\u0652\u0670\u0656-\u065F\u0610-\u061A\u06D6-\u06ED]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    // The text writes الليل and اللذان with one ل.
    .replace(/الل(?=[يذ]|اتي|ائي)/g, "ال")
    .replace(/ؤ/g, "و")
    .replace(/[ئى]/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ا/g, (match, offset) => (offset === 0 ? match : ""))

let lists = null
let source = null

// Built once for each list the store holds.
const getLists = () => {
  const { allWordsRoots } = useDataStore()
  if (lists && source === allWordsRoots) return lists

  const next = { forms: new Map(), words: new Map(), loose: new Map(), entries: new Map() }
  const add = (map, key, root) => key && !map.has(key) && map.set(key, root)
  for (const { root, words = "", forms = "", kind = null } of allWordsRoots) {
    if (!root) continue
    const own = { words: words.split(/\s+/).filter(Boolean), forms: forms.split(/\s+/).filter(Boolean), kind }
    next.entries.set(root, own)
    for (const word of own.words) {
      add(next.words, word, root)
      add(next.loose, loosely(word), root)
    }
    for (const form of own.forms) add(next.forms, ordered(form), root)
  }
  // الصلوٰة، الزكوٰة، الحيوٰة are typed الصلاة، الزكاة، الحياة.
  for (const [word, root] of [...next.words]) {
    if (word.endsWith("وة")) add(next.words, word.replace(/وة$/, "اة"), root)
  }
  // The root itself can be searched too, when it is not also a word.
  for (const root of next.entries.keys()) {
    add(next.words, root, root)
    add(next.loose, loosely(root), root)
  }

  const known = new Map()
  next.find = (word) => {
    if (!known.has(word)) {
      const plain = bare(word)
      known.set(
        word,
        next.forms.get(ordered(word)) ?? next.words.get(plain) ?? next.loose.get(loosely(plain)) ?? null,
      )
    }
    return known.get(word)
  }
  lists = next
  source = allWordsRoots
  return lists
}

// For a walk through the whole Quran: ask once, then call it for every word.
export const rootFinder = () => getLists().find

export const rootOf = (word) => (word ? getLists().find(word) : null)

// Letters that a search takes for one another, but that often tell two words
// apart: إيمان and أيمان, بكة and بكت.
const TELLING = /[أإآؤئةى]/g

// The root of a word the reader typed in everyday spelling. `textWords` are the
// words of the Quran with their vowels. The surest way comes first; the loose
// spelling is last, it takes بناها for بأنها.
export const rootOfTyped = (typed, textWords) => {
  if (!typed) return null
  const { forms, words } = getLists()
  // The text writes مائة and الزنى.
  const word = typed.replace(/^((?:ال)?م)ئ(?=[ةت])/, "$1ائ")
  const plain = bare(word)
  const known =
    forms.get(ordered(word)) ?? words.get(plain) ?? words.get(plain.replace(/ا$/, "ى"))
  if (known) return known

  const telling = plain.match(TELLING) || []
  const core = plain.replace(FRONT, "")
  const patterns = [generateWholeWordRegex(word)]
  if (plain.length > 2) patterns.push(generatePrefixedWordRegex(word))
  if (core.length > 2) patterns.push(generatePrefixedWordRegex(core))

  let second = null
  for (const pattern of patterns) {
    const found = textWords.filter((item) => pattern.test(item))
    const best = found.find((item) => telling.every((letter) => item.includes(letter)))
    if (best) return rootOf(best)
    second ??= found[0]
  }
  if (second) return rootOf(second)
  return rootOf(word) || (core.length > 2 && rootOf(core)) || null
}

export const kindOf = (root) => getLists().entries.get(root)?.kind || null

// Every spelling of a root's words, without vowels.
export const spellingsOf = (root) => {
  const entry = getLists().entries.get(root)
  return new Set(entry ? [...entry.words, ...entry.forms.map(bare)] : [])
}
