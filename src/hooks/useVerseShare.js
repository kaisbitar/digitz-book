// A verse to take along: into the clipboard, or to the share sheet of a phone.
// Always the full text (`shownText`), never the copy made for counting letters.
import { ref } from "vue"
import { suraTitle } from "@/utils/suraUtils"
import { t } from "@/i18n"
import { shownText } from "@/utils/verseText"

const nameOf = ({ fileName }) => String(fileName || "").replace(/[0-9]/g, "")

export const verseToText = (verse) =>
  `${shownText(verse).trim()}\n(${nameOf(verse)}: ${verse.verseIndex})`

export function useVerseShare() {
  const isCopied = ref(false)

  const copy = async (text) => {
    // Not there on a page without https.
    if (!navigator.clipboard) return
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      return
    }
    isCopied.value = true
    setTimeout(() => (isCopied.value = false), 1500)
  }

  const copyVerse = (verse) => copy(verseToText(verse))

  const shareVerse = async (verse) => {
    const url = `${location.origin}${import.meta.env.BASE_URL}sura/${parseInt(verse.fileName, 10)}/${verse.verseIndex}`
    const text = verseToText(verse)
    if (!navigator.share) return copy(`${text}\n${url}`)
    try {
      await navigator.share({ title: `${suraTitle(nameOf(verse))} · ${t("آية")} ${verse.verseIndex}`, text, url })
    } catch {
      // The reader closed the sheet.
    }
  }

  return { isCopied, copyVerse, shareVerse }
}
