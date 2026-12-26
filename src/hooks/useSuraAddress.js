// Keeps the address and the selected verse the same on the sura page, so a
// reload, a shared link, Back and the session tabs all agree.
// The verse view is the same address with ?detail=true, on top of the sura.
import { computed, nextTick, onMounted, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { processSuraNavigation } from "@/router/utils"
import { useDataStore } from "@/stores/dataStore"
import { useStore } from "@/stores/appStore"

export function useSuraAddress({ onArrive }) {
  const route = useRoute()
  const router = useRouter()
  const store = useStore()
  const dataStore = useDataStore()

  const isVerseOpen = computed(() => route.name === "sura" && !!route.query.detail)
  // The sura address the verse view was opened from.
  let openedFrom = null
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

  // The address of the selected verse. The whole Quran (0) has no number.
  const address = () => {
    const { suraNumber, verseIndex, tarteel } = store.getTarget
    const sura = Number(suraNumber)
    const query = { ...route.query }
    if (tarteel) query.tarteel = tarteel
    else delete query.tarteel
    return {
      name: "sura",
      // Empty, not left out: the router would keep the numbers of the last sura.
      params: sura
        ? { suraNumber: sura, verseIndex: verseIndex || 1 }
        : { suraNumber: "", verseIndex: "" },
      query,
    }
  }

  const follow = async () => {
    if (route.name === "sura") await go("replace", address())
  }

  // On a fresh load the Quran data can land before or after this page mounts.
  const apply = async () => {
    if (route.name !== "sura" || !dataStore.getOneQuranFile?.length) return
    processSuraNavigation(route)
    // An address without a verse, or with one that does not exist.
    await follow()
  }

  const openVerse = async (verse) => {
    store.setTarget({ ...verse, tarteel: store.getTarget.tarteel })
    await follow()
    openedFrom = route.path
    const to = address()
    await go("push", { ...to, query: { ...to.query, detail: "true" } })
  }

  const closeVerse = () => {
    const back = String(window.history.state?.back || "").split("?")[0]
    if (openedFrom && back === openedFrom) return router.back()
    const to = address()
    delete to.query.detail
    return go("replace", to)
  }

  // Sync: a write from here has to be recognised before the next one starts.
  watch(
    () => route.fullPath,
    async (path) => {
      const closed = wasOpen && !isVerseOpen.value && route.path === openedFrom
      wasOpen = isVerseOpen.value
      if (route.name !== "sura" || path === writing.path) return
      await nextTick()
      // Back out of the verse view: stay with the verse the reader went on to.
      if (closed) {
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

  return { isVerseOpen, openVerse, closeVerse }
}
