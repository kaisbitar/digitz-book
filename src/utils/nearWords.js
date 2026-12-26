// The words of the Quran nearest to one that is not in it as typed: a letter left
// out, one too many, two changed places, or a letter that sounds like another.
// It only compares; the reader is always told that the typed word was not found.
import { withoutMarks, FRONT } from "@/utils/searchText"

// How a word would be typed today, spelled one way: الصلوٰة and الصلاة, هديٰكم and
// هداكم become the same. Only to compare, never shown.
export const spelledPlainly = (word) =>
  withoutMarks(word)
    .replace(/ىٰ$/, "ى")
    .replace(/وٰ(?=[ةه]|ا?$)/g, "ا")
    .replace(/[ىي]ٰ(?=(?:ة|ك|كم|كما|كن|ه|ها|هم|هما|هن|ني|نا)$)/g, "ا")
    .replace(/[أإآٱٰ]/g, "ا")
    .replace(/الل(?=[يذ])/g, "ال")
    .replace(/ؤ/g, "و")
    .replace(/[ئى]/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ء/g, "")
    .replace(/اا+/g, "ا")
    .replace(/وو+/g, "و")

const WEAK = 0.4
const ALIKE = 0.5
const SWAPPED = 0.7
const OUTSIDE = 0.12
// Letters that are easily mistaken for one another, by ear or on the keyboard.
const SOUNDS = ["اوي", "هت", "هح", "حخ", "خغ", "سص", "سش", "ضظ", "ضد", "طت", "ذزظ", "ذد", "ثسذت", "قك", "قغ", "عا", "عغ", "بتثني", "جحخ", "رز", "فق", "صض", "طظ"]
const alike = new Set(
  SOUNDS.flatMap((group) => [...group].flatMap((a) => [...group].map((b) => a + b))),
)
const lone = (letter) => ("اوي".includes(letter) ? WEAK : 1)
const change = (a, b) => (a === b ? 0 : alike.has(a + b) ? ALIKE : 1)

// How far `typed` is from standing in `word`. Letters of the word before and after
// it cost little: they may simply not have been typed.
const distance = (typed, word, limit, outside = OUTSIDE) => {
  let before = null
  let row = Array.from({ length: word.length + 1 }, (_, j) => j * outside)
  for (let i = 1; i <= typed.length; i++) {
    const next = [row[0] + lone(typed[i - 1])]
    let best = next[0]
    for (let j = 1; j <= word.length; j++) {
      let cost = Math.min(
        row[j - 1] + change(typed[i - 1], word[j - 1]),
        row[j] + lone(typed[i - 1]),
        next[j - 1] + (i === typed.length ? Math.min(outside, lone(word[j - 1])) : lone(word[j - 1])),
      )
      if (before && j > 1 && typed[i - 1] === word[j - 2] && typed[i - 2] === word[j - 1]) {
        cost = Math.min(cost, before[j - 2] + SWAPPED)
      }
      next.push(cost)
      if (cost < best) best = cost
    }
    if (best > limit) return Infinity
    before = row
    row = next
  }
  return row[word.length]
}

const FARTHEST = 2.2
// So near that its verses can be shown at once.
const isNear = ({ cost }, letters) =>
  cost <= (letters < 4 ? 0.6 : letters < 6 ? 1.3 : 1.5)

let source = null
let keys = []
const keysOf = (entries) => {
  if (source !== entries) {
    source = entries
    keys = entries.map(([word, count]) => ({ word, count, key: spelledPlainly(word) }))
  }
  return keys
}

// `entries` are the words of the text without vowels: [[word, count]]. Nearest
// first; `sure` tells whether the first is near enough to show its verses.
export const nearWords = (typed, entries, max = 8) => {
  const whole = spelledPlainly(typed)
  const core = whole.replace(FRONT, "")
  const bare = withoutMarks(typed)
  if (whole.length < 2) return { words: [], sure: false }
  const found = []
  // Words of about the same length, compared from end to end: الموت for الوت, not
  // only words that happen to contain it, as طالوت.
  const alikeInFull = []
  for (const { word, count, key } of keysOf(entries)) {
    let cost = distance(whole, key, FARTHEST)
    if (core !== whole && core.length > 2) cost = Math.min(cost, distance(core, key, FARTHEST) + 0.1)
    // The same word in another spelling comes before all others.
    // Of two such words the one with the same letters: الموءدة, not المودة.
    if (key === whole) cost = distance(bare, withoutMarks(word), 9, 1) - 9
    if (cost <= FARTHEST) found.push({ word, count, cost })
    if (Math.abs(key.length - whole.length) < 3) {
      const full = distance(whole, key, 1.4, 1)
      if (full <= 1.4) alikeInFull.push({ word, count, cost: full })
    }
  }
  // Of two as near, the one that stands more often is likelier meant.
  const rank = ({ cost, count }) => cost - Math.log10(count) * 0.15
  const nearer = (a, b) => rank(a) - rank(b)
  found.sort(nearer)
  alikeInFull.sort(nearer)
  // One from each list in turn, each word once.
  const words = new Map()
  for (let i = 0; i < max; i++) {
    for (const item of [found[i], alikeInFull[i]]) {
      const key = item && withoutMarks(item.word).replace(/ٰ/g, "")
      if (item && !words.has(key)) words.set(key, item.word)
    }
  }
  return {
    words: [...words.values()].slice(0, max),
    sure: found.length > 0 && isNear(found[0], core.length || whole.length),
  }
}
