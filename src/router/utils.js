import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"

export async function processSuraNavigation(to) {
  if (!to.params.suraNumber) return

  const store = useStore()
  const dataStore = useDataStore()

  const oneQuranFile = dataStore.getOneQuranFile
  const verseIndex = to.params.verseIndex || 1

  const sura = oneQuranFile.filter((item) => parseInt(item.fileName) === Number(to.params.suraNumber))
  // A verse the sura does not have: the sura itself, from its beginning.
  const verse = sura.find((item) => item.verseIndex === Number(verseIndex)) || sura[0]
  if (verse) {
    store.setTarget({
      ...verse,
      // The address decides: a link without a word marks none.
      tarteel: to.query.tarteel || "",
    })
  }
}
