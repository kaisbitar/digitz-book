// Is a note on one word a note on the other? Another spelling is: الصلاة and الصلوٰة,
// رحمه and رحمة, with or without vowels. Another word is not: أن and إن, على and علي,
// مَن and مِن.
const VOWELS = /[\u064B-\u0652]/g
const lettersOf = (word) =>
  word
    .replace(VOWELS, "")
    .replace(/وٰ(?=[ةه])/g, "ا")
    .replace(/ىٰ/g, "ى")
    .replace(/ٰ/g, "ا")
    .replace(/اا+/g, "ا")
    .replace(/ه$/, "ة")
const vowelsOf = (word) => (word.match(VOWELS) || []).join("")

export const isSameWord = (a, b) => {
  if (!a || !b || lettersOf(a) !== lettersOf(b)) return false
  const [one, other] = [vowelsOf(a), vowelsOf(b)]
  return !one || !other || one === other
}
