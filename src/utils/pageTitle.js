// What a page is called: in the title of the browser tab, and on the way back to it.
import { readAt } from "@/utils/verseAt"
import { t } from "@/i18n"
import { suraTitle } from "@/utils/suraUtils"

const PAGES = {
  home: "المنزل",
  tarteel: "ترتيل",
  bawabat: "بوابات",
  ask: "اسأل",
  sessions: "الجلسات",
  tafsiri: "تدبري",
  "word-value": "قيمة الكلمات",
  "sura-analysis": "تحليل السورة",
  "quran-sound": "صوت القرآن",
  "duality-test": "الثنائية",
  letters: "حركة الحروف",
  thanks: "شكر وعرفان",
  Login: "تسجيل الدخول",
}

const suraOf = (number, index) => index?.[Number(number) || 0]

export const pageTitle = ({ name, params, query }, index) => {
  if (name === "sura") {
    const sura = suraOf(params.suraNumber, index)
    if (!sura) return ""
    const verse = params.verseIndex ?? 1
    return Number(params.suraNumber) && verse
      ? `${suraTitle(sura.suraName)} ${verse}`
      : suraTitle(sura.suraName)
  }
  if (name === "tarteel" && query.q) return String(query.q)
  if (name === "bawabat" && query.gate) return t("بوابة {names}", { names: String(query.gate).replace("-", " ") })
  if (name === "bawabat" && suraOf(query.sura, index)?.suraName && query.sura) {
    return `${t("بوابات سورة")} ${suraOf(query.sura, index).suraName}`
  }
  return PAGES[name] ? t(PAGES[name]) : ""
}

// The same, as a place to go back to: "نتائج رحمة" says more than "رحمة".
// A verse that is open beside the results or the assistant is the place, not the page.
const nameOfOpen = ({ query }, index) => {
  const at = readAt(query?.at)
  const name = at && suraOf(at.sura, index)?.suraName
  return name && `${name} ${at.from}`
}
export const placeName = (route, index) =>
  nameOfOpen(route, index) ||
  (  route.name === "tarteel" && route.query.q
    ? t("نتائج {word}", { word: route.query.q })
    : pageTitle(route, index))
