// Counted nouns. Arabic has four forms: one, two, 3–10 (plural), 11 and more (singular).
import { isEnglish } from "@/i18n"

const NOUNS = {
  time: { ar: ["مرة واحدة", "مرتين", "مرات", "مرة"], en: ["time", "times"] },
  sura: { ar: ["سورة واحدة", "سورتين", "سور", "سورة"], en: ["sura", "suras"] },
  form: { ar: ["مشتق واحد", "مشتقان", "مشتقات", "مشتقًا"], en: ["form", "forms"] },
  verse: { ar: ["آية واحدة", "آيتان", "آيات", "آية"], en: ["verse", "verses"] },
  word: { ar: ["كلمة واحدة", "كلمتان", "كلمات", "كلمة"], en: ["word", "words"] },
  letter: { ar: ["حرف واحد", "حرفان", "أحرف", "حرفًا"], en: ["letter", "letters"] },
}

export const counted = (n, noun) => {
  const { ar, en } = NOUNS[noun]
  if (isEnglish) return `${n} ${en[n === 1 ? 0 : 1]}`
  if (n === 1) return ar[0]
  if (n === 2) return ar[1]
  return `${n} ${n <= 10 ? ar[2] : ar[3]}`
}
