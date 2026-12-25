// A verse to take along: into the clipboard, or to the share sheet of a phone.
// Always the full text, never the copy made for counting letters: until the full text
// is here, `canShare` is false and nothing is taken along.
import { computed, ref } from "vue"
import { suraTitle } from "@/utils/suraUtils"
import { t } from "@/i18n"
import { useDataStore } from "@/stores/dataStore"

const nameOf = ({ fileName }) => String(fileName || "").replace(/[0-9]/g, "")

const verseToText = (verse, fullText) =>
  `${fullText.trim()}\n(${nameOf(verse)}: ${verse.verseIndex})`

export function useVerseShare() {
  const isCopied = ref(false)
  const dataStore = useDataStore()
  const fullTextOf = (verse) => dataStore.allVersesWithTashkeel[verse.verseNumberToQuran - 1]
  const canShare = computed(() => dataStore.allVersesWithTashkeel.length > 0)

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

  const copyVerse = (verse) => {
    const fullText = fullTextOf(verse)
    return fullText && copy(verseToText(verse, fullText))
  }

  const shareVerse = async (verse) => {
    const fullText = fullTextOf(verse)
    if (!fullText) return
    const url = `${location.origin}${import.meta.env.BASE_URL}sura/${parseInt(verse.fileName, 10)}/${verse.verseIndex}`
    const text = verseToText(verse, fullText)
    if (!navigator.share) return copy(`${text}\n${url}`)
    try {
      await navigator.share({ title: `${suraTitle(nameOf(verse))} · ${t("آية")} ${verse.verseIndex}`, text, url })
    } catch {
      // The reader closed the sheet.
    }
  }

  return { isCopied, canShare, copyVerse, shareVerse }
}
