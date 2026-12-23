// Chooses the dictionary entry that says most about a word, and cuts it down
// to one line. The dictionaries are searched by root, so the first entry can
// be far from the word (يوسف gives a fruit, يوسف أفندي).

import { PROPHETS } from "@/assets/contextMentions"

const bare = (text) =>
  String(text || "")
    .replace(/\[.*?\]/g, "")
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .trim()

// The short vowels on each letter but the last, which follows the grammar.
const vowelsOf = (text) => {
  const letters = []
  for (const char of String(text || "").replace(/\[.*?\]/g, "")) {
    if (/[\u064E\u064F\u0650\u0651\u0652]/.test(char)) {
      if (letters.length) letters[letters.length - 1].marks += char
    } else if (/[\u0621-\u063A\u0641-\u064A\u0671]/.test(char)) {
      letters.push({ letter: bare(char), marks: "" })
    }
  }
  if (letters[0]?.letter === "ا" && letters[1]?.letter === "ل") letters.splice(0, 2)
  // A sun letter doubled by the article is not doubled in the dictionary.
  if (letters[0]) letters[0].marks = letters[0].marks.replace("\u0651", "")
  return letters.slice(0, -1)
}

// How well the headword's vowels agree with the Quran word's: أَرْض is not أَرَّضَ.
const vowelScore = (word, head) => {
  const other = vowelsOf(head)
  return vowelsOf(word).reduce((score, { letter, marks }, i) => {
    if (other[i]?.letter !== letter) return score
    if (marks.includes("\u0651") !== other[i].marks.includes("\u0651")) return score - 15
    const vowel = (value) => value.match(/[\u064E\u064F\u0650\u0652]/)?.[0]
    const [a, b] = [vowel(marks), vowel(other[i].marks)]
    return a && b ? score + (a === b ? 4 : -6) : score
  }, 0)
}

const withoutArticle = (text) => bare(text).replace(/^(و|ف)?(ب|ك|ل)?ال/, "")

// When the dictionary has the word itself, short modern definitions are best.
const WORD_DICTIONARIES = [
  "الوسيط",
  "معجم اللغة العربية المعاصرة",
  "معجم الغني",
  "مختار الصحاح",
  "القاموس",
  "مقاييس اللغة",
]

// إبراهيم is written إبرٰهيم and, in sura 2, إبرٰهم.
const PROPHET_NAMES = new Set(
  [...Object.values(PROPHETS), "إبرهيم", "إبرهم"].map(withoutArticle),
)

// When only the root is listed, لسان العرب and الوسيط open with its basic
// sense (جنّ: ستر); modern dictionaries often open with a late, rare verb.
const ROOT_DICTIONARIES = [
  "لسان العرب",
  "الوسيط",
  "مختار الصحاح",
  "معجم اللغة العربية المعاصرة",
  "معجم الغني",
  "القاموس",
]

// Drops the grammar notes that open an entry and keeps the sense itself.
const clean = (meaning) => {
  let text = meaning
    .replace(/\{[^}]*\}|﴿[^﴾]*﴾/g, "")
    .replace(/\([^()]*(ج|ف|مص|فا|مف|صِيغَة|صيغة)\s?[:.][^()]*\)/g, "")
    .replace(/جذ\s?\.\s?:\s?\([^)]*\)\s?\|?/g, "")
    .replace(/^\s*\((ف|مص|فا|مف|ج|مذ|صيغ)[^)]*\)\.?/, "")
  // "آسَفُ… 1. "أَسِفَ لِرُسوبِهِ": حَزِنَ": the sense follows the example.
  const example = text.match(/1\s?[.\-]\s?"[^"]*"\s?:\s?(.+)/)
  const bullet = text.match(/•[^:]*:\s?(.+)/)
  // "يَصْبِر، صَبْرًا، فهو صابر • صبَر الشَّخصُ: تجلَّد".
  if (bullet) text = bullet[1]
  else if (example) text = example[1]
  text = text
    .replace(/^\s*1\s?[.\-]\s?/, "")
    // "ـِ صَبْراً: تجلَّد".
    .replace(/^\s*ـ[َُِ]?[^:]{0,30}:\s?/, "")
    .replace(/^\s*ـ\s?/, "")
    // "تَعْذيبًا فُلانًا: أوقَعَ به العَذابَ".
    .replace(/^[^:]{0,30}\u064B[^:]{0,20}:\s?/, "")
    .split(/\s(?=2\s?[.\-])|•|[؛;]|\.\s|وـ|\[|\*|«| قال[َ]? |قَالَ|\sـ\s/)[0]
    .replace(/["“”]/g, "")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .replace(/[\s.،:|]+$/, "")
    .replace(/^[\s.،:|]+/, "")
  if (text.length <= 90) return text
  return `${text.slice(0, 90).replace(/\s+\S*$/, "")}…`
}

export const pickMeaning = (entries, word, root) => {
  const target = withoutArticle(word)
  // الرَّحْمَٰن is listed as رَحْمَان: try the dagger alef as a letter too.
  const spelled = withoutArticle(String(word).replace(/\u0670/g, "ا"))
  const rootText = bare(root)
  const isName = PROPHET_NAMES.has(target)
  let best = null
  for (const entry of entries || []) {
    // Shown on its own, in full sentences.
    if (entry.isIbnFaris) continue
    const head = withoutArticle(entry.word)
    const dictionary = entry.dictionary.replace(/["\]]+$/, "").trim()
    const mentions = bare(entry.meaning).split(/[^\u0621-\u064A]+/).some(
      (other) => withoutArticle(other) === target,
    )
    // Only the word itself or its root: anything else is a neighbour, unless
    // its meaning speaks of the word (عَذَّبَ: أوقع به العذاب).
    let score = 0
    const exact = head === target || head === spelled
    if (exact) score = 100
    else if (head === rootText) score = 60
    else if (mentions && head.includes(rootText)) score = 40
    else continue
    // A prophet's name means the prophet, not a razor or a fruit.
    if (isName && !/نبي|رسول/.test(bare(entry.meaning).slice(0, 80))) continue
    const order = exact ? WORD_DICTIONARIES : ROOT_DICTIONARIES
    const rank = order.indexOf(dictionary)
    score += rank < 0 ? 0 : 24 - rank * 4
    // Vowels tell the word's own entry apart (نُور from نَوْر). For another form
    // of the root, only avoid the doubled verbs.
    if (exact) score += vowelScore(word, entry.word)
    else if (entry.word.includes("\u0651")) score -= 15
    if (mentions) score += 30
    // The verbal noun (مص.) is the plain sense of a root: رَحْمَة, not a rare verb.
    else if (!exact && /^\s*جذ[^|]*\|\s*\(مص/.test(entry.meaning)) score += 14
    const text = clean(entry.meaning)
    if (text.length < 4) continue
    // A named fruit, place or narrator is not the sense of the root.
    const start = entry.meaning.slice(0, 120)
    if (/المُ?حَدِّثُ|أفندي|مَوْضِع|اسْمُ رَجُلٍ|شَجر|فاكِهَة|فَاكِهَةٌ|البالي|بَلِيَ|الغَجَرِ|اِشْتَكَت/.test(start)) score -= 50
    if (text.length < 12) score -= 8
    if (!best || score > best.score) {
      best = {
        score,
        text,
        headword: entry.word.replace(/\[.*?\]/g, "").trim(),
        dictionary,
      }
    }
  }
  if (best && best.score > 20) return best
  if (isName) return { headword: word, text: "اسمُ نبيٍّ ذُكر في القرآن", dictionary: "" }
  return null
}
