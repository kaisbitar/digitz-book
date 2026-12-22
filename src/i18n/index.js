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
    result = result.replaceAll(`{${key}}`, value)
  }
  return result
}

export const setLocale = (next) => {
  localStorage.setItem(KEY, next)
  location.reload()
}

export const applyDocumentLocale = () => {
  document.documentElement.lang = locale
  document.documentElement.dir = isEnglish ? "ltr" : "rtl"
}
