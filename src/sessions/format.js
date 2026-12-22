// How the sessions page writes numbers, dates and durations.
import { locale, t } from "@/i18n"

export const dateLocale = locale === "en" ? "en-GB" : "ar"

export const number = (n) => n.toLocaleString(dateLocale)

export const duration = (time) => {
  const minutes = Math.round(time / 60000)
  if (!minutes) return time ? t("أقل من دقيقة") : t("{n} د", { n: number(0) })
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (!hours) return t("{n} د", { n: number(minutes) })
  return rest
    ? t("{h} س {n} د", { h: number(hours), n: number(rest) })
    : t("{h} س", { h: number(hours) })
}

export const dateTime = (time) =>
  new Date(time).toLocaleString(dateLocale, { dateStyle: "medium", timeStyle: "short" })
