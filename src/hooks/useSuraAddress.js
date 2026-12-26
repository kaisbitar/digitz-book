// Keeps the address and the selected verse the same on the sura page, so a
// reload, a shared link, Back and the session tabs all agree.
// The verse view is the same address with ?detail=true, on top of the sura.
import { computed, nextTick, onMounted, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { openedAt } from "@/hooks/useWayBack"
import { processSuraNavigation } from "@/router/utils"
import { useDataStore } from "@/stores/dataStore"
import { useStore, WHOLE_QURAN } from "@/stores/appStore"

export function useSuraAddress({ onArrive }) {
  const route = useRoute()
  const router = useRouter()
  const store = useStore()
  const dataStore = useDataStore()

  const isVerseOpen = computed(() => route.name === "sura" && !!route.query.detail)
  // The sura address the verse view was opened from. After a visit to another page it
  // stands in the history.
  const pathBefore = () => {
    const [path, query = ""] = String(window.history.state?.back || "").split("?")
    return path.startsWith("/sura/") && !query.includes("detail=") ? path : null
  }
  const isOpenedHere = () => openedAt.value === window.history.state?.position || pathBefore()?.split("/")[2] === String(route.params.suraNumber)
  let openedFrom = isVerseOpen.value && isOpenedHere() ? pathBefore() : null
  let wasOpen = isVerseOpen.value
  // The address being written here, so that arriving at it changes nothing.
  let writing = { path: null, done: null }

  const go = (method, to) => {
    const path = router.resolve(to).fullPath
    if (path === route.fullPath) return Promise.resolve()
    if (writing.path === path) return writing.done
    const done = router[method](to).finally(() => {
      if (writing.path === path) writing = { path: null, done: null }
    })
    writing = { path, done }
    return done
  }

  // The address of the selected verse. The whole Quran is sura 0.
  const address = () => {
    const { suraNumber, verseIndex, tarteel } = store.getTarget
    const sura = Number(suraNumber)
    const query = { ...route.query }
    if (tarteel) query.tarteel = tarteel
    else delete query.tarteel
    return {
      name: "sura",
      params: { suraNumber: sura, verseIndex: verseIndex || 1 },
      query,
    }
  }

  let isOpening = false

  const follow = async () => {
    if (route.name === "sura" && !isOpening) await go("replace", address())
  }

  // On a fresh load the Quran data can land before or after this page mounts.
  const apply = async () => {
    if (route.name !== "sura" || !dataStore.getOneQuranFile?.length) return
    processSuraNavigation(route)
    // An address without a verse, or with one that does not exist.
    await follow()
  }

  const openVerse = async (verse) => {
    // The place in the whole Quran keeps its own address, to come back to.
    isOpening = store.isWholeQuran
    store.setTarget({ ...verse, tarteel: store.getTarget.tarteel })
    await follow()
    openedFrom = route.path
    const to = address()
    await go("push", { ...to, query: { ...to.query, detail: "true" } })
    isOpening = false
    openedAt.value = window.history.state?.position ?? null
  }

  // Escape and the header lead to the same place.
  const closeVerse = () => (window.history.state?.back ? router.back() : openInSura())
  // The verse in its sura, for a verse view that was opened from somewhere else.
  const openInSura = () => {
    const to = address()
    delete to.query.detail
    return go("replace", to)
  }

  // Sync: a write from here has to be recognised before the next one starts.
  watch(
    () => route.fullPath,
    async (path) => {
      const closed = wasOpen && !isVerseOpen.value && route.path === openedFrom
      // Opened by an address, a tab or a link: where it was opened from is another place.
      if (isVerseOpen.value && !wasOpen && path !== writing.path) openedFrom = isOpenedHere() ? pathBefore() : null
      if (wasOpen && !isVerseOpen.value && route.name === "sura") openedAt.value = null
      wasOpen = isVerseOpen.value
      if (route.name !== "sura" || path === writing.path) return
      await nextTick()
      // Back out of the verse view: stay with the verse the reader went on to.
      if (closed) {
        const { verseNumberToQuran, verseText, tarteel } = store.getTarget
        if (Number(route.params.suraNumber) === 0) store.setTarget({ fileName: WHOLE_QURAN, verseIndex: Number(verseNumberToQuran), verseText, tarteel })
        await follow()
        openedFrom = route.path
      } else await apply()
      onArrive()
    },
    { flush: "sync" },
  )

  watch(
    () => [store.getTarget.fileName, store.getTarget.verseIndex, store.getTarget.tarteel].join("|"),
    follow,
  )
  watch(() => dataStore.getOneQuranFile, apply)
  onMounted(apply)

  return { isVerseOpen, openVerse, closeVerse, openInSura }
}
