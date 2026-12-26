// The way back, the same on every page (`AppBack.vue`), and what a page looked like
// when the reader left it, so that they find it again as it was.
//
// Where Back leads is what the router writes into the history. A page that was opened
// from outside (a shared link, a bookmark) has nothing before it: it leads one step up.
import { computed, nextTick, onMounted, onUnmounted, shallowRef, watch } from "vue"
import { useRouter } from "vue-router"
import { useDataStore } from "@/stores/dataStore"
import { placeName } from "@/utils/pageTitle"

// The entry of the history on screen.
const entry = shallowRef({ position: 0, back: null })
// What the pages left behind: position in the history → { name: what it kept }.
const left = new Map()
const keepers = new Set()

// Called once, by the router.
export const watchHistory = (router) => {
  let isPop = false
  router.options.history.listen(() => (isPop = true))
  // Before the page changes, while it still stands on the screen.
  router.beforeEach(() => {
    if (!keepers.size) return
    left.set(entry.value.position, new Map([...keepers].map(({ name, save }) => [name, save()])))
  })
  router.afterEach((to, from, failure) => {
    const wasPop = isPop
    isPop = false
    // Nothing moved: an open window took the Back for itself.
    if (failure) return
    const { position = 0, back = null } = window.history.state || {}
    // A new page: what stood in its place in the history is gone.
    if (!wasPop) for (const key of [...left.keys()]) if (key >= position) left.delete(key)
    entry.value = { position, back }
  })
}

// One step up, for a page with nothing before it.
const parentOf = ({ name, params, query }) => {
  if (name === "sura" && query.detail) {
    const { detail, ...rest } = query
    return { name, params, query: rest }
  }
  if (name === "bawabat" && (query.gate || query.sura)) return { name }
  if (name === "tarteel" && query.view) return { name }
  return { name: "home" }
}

export function useWayBack() {
  const router = useRouter()
  const dataStore = useDataStore()

  // The page that Back leads to.
  const before = computed(() =>
    router.resolve(entry.value.back ?? parentOf(router.currentRoute.value)),
  )
  // The verse view, opened in its sura: Back closes it, at the verse last seen there.
  const isFromSura = computed(() => {
    const { name, params, query } = router.currentRoute.value
    const { name: was, params: old, query: how } = before.value
    return name === "sura" && !!query.detail && was === name && !how.detail && old.suraNumber === params.suraNumber
  })
  const place = computed(() =>
    placeName(
      isFromSura.value ? { ...before.value, params: { ...before.value.params, verseIndex: "" } } : before.value,
      dataStore.getQuranIndex,
    ),
  )
  const goBack = () => (entry.value.back ? router.back() : router.replace(before.value))

  return { before, place, isFromSura, goBack }
}

const TRIES = 20

// Keeps some refs of a page, and how far its parts are scrolled, for when the reader
// comes back to it with Back or Forward.
//   page    the name of its route; left out by what is there on every page
//   scroll  selectors of the parts that scroll
//   state   { name: ref }
//   fresh   runs when the same page opens at a new place instead (another gate)
//   settle  runs after the refs are back and before scrolling
export function useReturn(name, { page, scroll = [], state = {}, fresh, settle } = {}) {
  const router = useRouter()
  const parts = () => scroll.map((selector) => document.querySelector(selector))
  const keeper = {
    name,
    save: () => ({
      tops: parts().map((part) => part?.scrollTop || 0),
      state: Object.fromEntries(Object.entries(state).map(([key, item]) => [key, item.value])),
    }),
  }

  const takeUp = () => {
    const kept = left.get(entry.value.position)?.get(name)
    for (const [key, value] of Object.entries(kept?.state || {})) state[key].value = value
    return kept
  }
  // A long list can need a moment until there is something to scroll.
  const scrollBack = async ({ tops }) => {
    await settle?.()
    await nextTick()
    const { position } = entry.value
    let tries = 0
    const step = () => {
      if (entry.value.position !== position) return
      const isThere = parts().every((part, at) => {
        if (!tops[at]) return true
        if (part) part.scrollTop = tops[at]
        return part && Math.abs(part.scrollTop - tops[at]) < 2
      })
      if (!isThere && ++tries < TRIES) setTimeout(step, 50)
    }
    step()
  }

  const atStart = takeUp()
  onMounted(() => {
    keepers.add(keeper)
    if (atStart) scrollBack(atStart)
  })
  onUnmounted(() => keepers.delete(keeper))

  watch(entry, (now, old) => {
    // The address of the same place was only corrected, or the page is on its way out.
    if (now.position === old.position) return
    if (page && router.currentRoute.value.name !== page) return
    const kept = takeUp()
    if (kept) scrollBack(kept)
    else fresh?.()
  })

  // What was kept, on a page that opens because the reader came back to it.
  return atStart
}
