// The interface is written in Arabic. English is a lookup from the Arabic
// text, so a missing entry falls back to Arabic.
//
// The language is read once when the app starts and changing it reloads the
// page, so t() can be used anywhere, also in constants.
//
// This translates the interface only. The Quran text, the dictionaries and the
// letter meanings stay in Arabic.
import en from "./en"

const KEY = "RusulLang"

const stored = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export const locale = stored() === "en" ? "en" : "ar"
export const isEnglish = locale === "en"
// Between the items of a list.
export const comma = isEnglish ? ", " : "، "

// t("وردت {n} مرة", { n: 3 })
export const t = (text, values) => {
  let result = (isEnglish && en[text]) || text
  for (const [key, value] of Object.entries(values || {})) {
    // An Arabic word in an English sentence keeps to itself, or it takes a number that
    // follows with it to the other side.
    const isApart = isEnglish && /[\u0621-\u064A]/.test(value)
    result = result.replaceAll(`{${key}}`, isApart ? `\u2068${value}\u2069` : value)
  }
  return result
}

// "1 Verse", but "2 Verses". Arabic keeps the label as it is.
export const unit = (label, count) => (isEnglish && Number(count) === 1 ? label.replace(/s$/, "") : label)

export const setLocale = (next) => {
  localStorage.setItem(KEY, next)
  location.reload()
}

export const applyDocumentLocale = () => {
  document.documentElement.lang = locale
  document.documentElement.dir = isEnglish ? "ltr" : "rtl"
}
