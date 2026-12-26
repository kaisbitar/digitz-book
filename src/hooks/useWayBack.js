// The way back, the same on every page (`AppBack.vue`), and what a page looked like
// when the reader left it, so that they find it again as it was.
//
// Where Back leads is what the router writes into the history. A page that was opened
// from outside (a shared link, a bookmark) has nothing before it: it leads one step up.
import { closeTopWindow, topWindow } from "@/utils/topWindow"
import { computed, nextTick, onMounted, onUnmounted, shallowRef, watch } from "vue"
import { useRouter } from "vue-router"
import { useDataStore } from "@/stores/dataStore"
import { placeName } from "@/utils/pageTitle"

// The entry of the history on screen.
const now = () => ({ position: window.history.state?.position ?? 0, back: window.history.state?.back ?? null })
const entry = shallowRef(now())
// What the pages left behind: position in the history → { name: what it kept }. A phone
// loads a page again when it comes back from the background, so it outlives a reload.
const KEY = "RusulPlaces"
const readPlaces = () => {
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY) || "[]")
    sessionStorage.removeItem(KEY)
    return kept.map(([position, places]) => [position, new Map(places)])
  } catch {
    return []
  }
}
const left = new Map(readPlaces())
const keepers = new Set()

// A tab of the session leads to a new entry of the history, and still to a place where
// the reader has been: it says beforehand what is to be found there.
let coming = null
export const expectReturn = (name, kept) => (coming = kept ? { name, kept } : null)
// What a keeper left at the place on screen, or would leave now.
// Someone has logged out: what they had begun to write is not for the next one.
export const forgetPlaces = () => {
  left.clear()
  coming = null
}
export const placeOnScreen = (name) =>
  left.get(entry.value.position)?.get(name) || [...keepers].find((keeper) => keeper.name === name)?.save()

const keepPlace = () => {
  if (keepers.size) left.set(entry.value.position, new Map([...keepers].map(({ name, save }) => [name, save()])))
}
// For a page that changes before its address does, as the results do while typing.
let keptAt = 0
const JUST_NOW = 1000
export const leaveNow = () => {
  keepPlace()
  keptAt = Date.now()
}

// The place in the history where the verse view was opened from its sura.
export const openedAt = shallowRef(null)

// What lies over the page on a phone, a menu or a list: Back closes it and stays.
const covers = new Set()
// `onEscape`: what Escape does there, if it is more than closing.
export function useBackCloses(isOpen, close, { onEscape = close } = {}) {
  const cover = { isOpen, close, onEscape }
  // What was opened last lies on top, and closes first.
  watch(isOpen, (open) => open && covers.delete(cover) && covers.add(cover))
  onMounted(() => covers.add(cover))
  onUnmounted(() => covers.delete(cover))
}

// Called once, by the router.
export const watchHistory = (router) => {
  let isPop = false
  router.options.history.listen(() => (isPop = true))
  // Escape closes what lies over the page, as Back does.
  window.addEventListener(
    "keydown",
    (event) => {
      const cover = event.key === "Escape" && !topWindow() && [...covers].reverse().find(({ isOpen }) => isOpen())
      if (!cover) return
      event.stopPropagation()
      cover.onEscape()
    },
    true,
  )
  window.addEventListener("pagehide", () => {
    keepPlace()
    try {
      sessionStorage.setItem(KEY, JSON.stringify([...left].map(([position, places]) => [position, [...places]])))
    } catch {
      // Without storage only the places are lost.
    }
  })
  // Before the page changes, while it still stands on the screen.
  router.beforeEach(() => {
    // A menu lies over everything else, and closes alone.
    if (isPop && topWindow() && closeTopWindow()) return false
    const cover = isPop && [...covers].reverse().find(({ isOpen }) => isOpen())
    if (cover) {
      cover.close()
      return false
    }
    // Any other menu or window.
    if (isPop && closeTopWindow()) return false
    if (Date.now() - keptAt > JUST_NOW) keepPlace()
    keptAt = 0
  })
  router.afterEach((to, from, failure) => {
    const wasPop = isPop
    isPop = false
    // Nothing moved: an open window took the Back for itself.
    if (failure) return
    const { position = 0, back = null } = window.history.state || {}
    // A new page: what stood in its place in the history is gone, and what came after it. A
    // corrected address changes nothing there. Nor does a reload.
    const isNew = position > entry.value.position
    if (!wasPop && from.matched.length && isNew) for (const key of [...left.keys()]) if (key >= position) left.delete(key)
    if (coming) left.set(position, new Map([[coming.name, coming.kept]]))
    coming = null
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
    const isHere = old.suraNumber === params.suraNumber || openedAt.value === entry.value.position
    return name === "sura" && !!query.detail && was === name && !how.detail && isHere
  })
  const place = computed(() => {
    const { suraNumber } = router.currentRoute.value.params
    const isWhole = Number(before.value.params.suraNumber) === 0
    return placeName(
      isFromSura.value && !isWhole ? { ...before.value, params: { suraNumber, verseIndex: "" } } : before.value,
      dataStore.getQuranIndex,
    )
  })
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
//   once    only when the page opens, not while it stays: a verse opened beside the
//           assistant changes the address, and not what is being written there
//   settle  runs after the refs are back and before scrolling, with what was kept
export function useReturn(name, { page, scroll = [], state = {}, fresh, settle, once = false } = {}) {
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
    const here = left.get(entry.value.position)
    const kept = here?.get(name)
    for (const [key, value] of Object.entries(kept?.state || {})) state[key].value = value
    // Used once: from now on the page itself knows better.
    here?.delete(name)
    return kept
  }
  // A long list can need a moment until there is something to scroll.
  const scrollBack = async (kept) => {
    const { tops } = kept
    const { position } = entry.value
    // `false`: the page has moved on, and does not want its old place.
    if ((await settle?.(kept.state, tops)) === false) return
    await nextTick()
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
    if (once || now.position === old.position) return
    if (page && router.currentRoute.value.name !== page) return
    const kept = takeUp()
    if (kept) scrollBack(kept)
    else fresh?.()
  })

  // What was kept, on a page that opens because the reader came back to it.
  return atStart
}
