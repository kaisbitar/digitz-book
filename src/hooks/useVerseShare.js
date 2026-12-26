// Verses to take along: into the clipboard, or to the places where people share.
// Always the full text, never the copy made for counting letters: until the full text
// is here, `canShare` is false and nothing is taken along.
import { computed, ref } from "vue"
import { t } from "@/i18n"
import { useDataStore } from "@/stores/dataStore"
import { suraTitle } from "@/utils/suraUtils"

const nameOf = ({ fileName }) => String(fileName || "").replace(/[0-9]/g, "")
export const linkTo = (path) => `${location.origin}${import.meta.env.BASE_URL}${path}`

export function useVerseShare() {
  const isCopied = ref(false)
  const dataStore = useDataStore()
  const canShare = computed(() => dataStore.allVersesWithTashkeel.length > 0)

  // One verse, or several in a row by their numbers in the Quran. Several have their
  // numbers with them, and a passage over two suras names both.
  const textOf = (from, to = from) => {
    const suras = []
    for (let number = from; number <= to; number++) {
      const verse = dataStore.getOneQuranFile[number - 1]
      const text = dataStore.allVersesWithTashkeel[number - 1]?.trim()
      if (!verse || !text) return ""
      if (suras.at(-1)?.name !== nameOf(verse)) suras.push({ name: nameOf(verse), verses: [] })
      suras.at(-1).verses.push({ text, at: verse.verseIndex })
    }
    return suras
      .map(({ name, verses }) => {
        const last = verses.at(-1).at
        const isOne = verses.length === 1
        const text = verses.map((verse) => (isOne ? verse.text : `${verse.text} (${verse.at})`)).join("\n")
        return `${text}\n(${name}: ${isOne ? last : `${verses[0].at}-${last}`})`
      })
      .join("\n\n")
  }

  // What the share menu needs of a passage.
  const passage = (from, to = from) => {
    const first = dataStore.getOneQuranFile[from - 1]
    const last = dataStore.getOneQuranFile[to - 1]
    if (!first || !last) return null
    const start = `${suraTitle(nameOf(first))} ${first.verseIndex}`
    const place = to === from ? start : nameOf(last) === nameOf(first) ? `${start}-${last.verseIndex}` : `${start} – ${suraTitle(nameOf(last))} ${last.verseIndex}`
    return { text: textOf(from, to), title: place, url: linkTo(`sura/${parseInt(first.fileName, 10)}/${first.verseIndex}`) }
  }

  const copy = async (text) => {
    // Not there on a page without https.
    if (!text || !navigator.clipboard) return false
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      return false
    }
    isCopied.value = true
    setTimeout(() => (isCopied.value = false), 1500)
    return true
  }
  const copyVerse = (verse) => copy(textOf(Number(verse.verseNumberToQuran)))

  return { isCopied, canShare, copy, copyVerse, passage }
}

// Where people share. Each opens its own page with the text in it, and the reader sends it.
// X takes 280 letters, and counts an Arabic letter as one and a link as 23. A longer verse
// goes as its place and its link: the text of the Quran is never cut.
const X_LETTERS = 280 - 23 - 2
export const PLACES = [
  { key: "whatsapp", name: "WhatsApp", icon: "mdi-whatsapp", link: ({ text, title, url }) => `https://wa.me/?text=${encodeURIComponent(`${text || title}\n${url}`)}` },
  // Facebook takes only a link: the text goes into the clipboard, to be pasted.
  { key: "facebook", name: "Facebook", icon: "mdi-facebook", isPasted: true, link: ({ url }) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
  {
    key: "x",
    name: "X",
    icon: "svg:M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z",
    link: ({ text, title, url }) =>
      `https://x.com/intent/post?text=${encodeURIComponent(text && [...text].length <= X_LETTERS ? text : title)}&url=${encodeURIComponent(url)}`,
  },
]
