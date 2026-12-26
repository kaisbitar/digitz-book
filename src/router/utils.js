import { useStore, WHOLE_QURAN } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { noSuchPlace } from "@/utils/looseText"
import { whyNowhere } from "@/utils/suraUtils"

export async function processSuraNavigation(to) {
  if (!to.params.suraNumber) return

  const store = useStore()
  const dataStore = useDataStore()

  const oneQuranFile = dataStore.getOneQuranFile
  const verseIndex = to.params.verseIndex || 1
  const tarteel = to.query.tarteel || ""

  // 0 is the whole Quran, and its verses are counted from the first of the Quran.
  if (Number(to.params.suraNumber) === 0) {
    const at = Math.min(Math.max(Number(verseIndex) || 1, 1), oneQuranFile.length)
    store.setTarget({ fileName: WHOLE_QURAN, verseIndex: at, verseText: oneQuranFile[at - 1]?.verseText, tarteel })
    return
  }

  // A link to a verse that does not exist: say so, instead of showing another one in silence.
  const nowhere = noSuchPlace(`${to.params.suraNumber}:${to.params.verseIndex || 1}`, dataStore.getQuranIndex)
  if (nowhere) store.notice = whyNowhere(nowhere)

  const sura = oneQuranFile.filter((item) => parseInt(item.fileName) === Number(to.params.suraNumber))
  // A verse the sura does not have: the sura itself, from its beginning.
  const verse = sura.find((item) => item.verseIndex === Number(verseIndex)) || sura[0]
  if (verse) {
    store.setTarget({
      ...verse,
      // The address decides: a link without a word marks none.
      tarteel,
    })
  }
}
