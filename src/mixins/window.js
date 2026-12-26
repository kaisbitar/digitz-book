import { nextTick } from "vue"
import { useGoTo } from "vuetify"

// A place to return to instead of the active verse: { container, top }. The
// page scrolls to its verse as it opens, so this has to win over that.
let pending = null
const applyPending = () => {
  if (pending.isTaken) return
  const element = document.querySelector(pending.container)
  if (element) element.scrollTop = pending.top
}
// The last place that was restored, until the reader scrolls: a font that arrives late
// moves the lines, and the place has to be found again.
let restored = null
// `of`: what stands in the container, the sura. Another one has its own place.
export const restoreAgain = (container, of) => {
  if (restored?.container !== container || restored.isTaken || restored.of !== of) return false
  restoreScroll(container, restored.top, of)
  return true
}
const HANDS = ["wheel", "touchstart", "pointerdown", "keydown"]
export const restoreScroll = (container, top, of) => {
  const mine = { container, top, of }
  pending = mine
  // The reader has begun to scroll: from then on the place is theirs. It stays pending, so
  // that the page does not go to its verse instead.
  const takeOver = () => {
    mine.isTaken = true
    HANDS.forEach((name) => window.removeEventListener(name, takeOver))
  }
  HANDS.forEach((name) => window.addEventListener(name, takeOver, { passive: true }))
  mine.since = Date.now()
  restored = mine
  setTimeout(() => pending === mine && applyPending(), 350)
  setTimeout(() => {
    if (pending !== mine) return
    applyPending()
    pending = null
  }, 900)
}

// Something that uses the keyboard itself: a field, a button, a menu, a list or a dialog.
export const isControl = (element) =>
  !!element?.closest?.("input, textarea, select, button, a, summary, nav, [contenteditable], [role=button], .v-list-item, .v-overlay")

export function useWindow(elementRef) {
  const goTo = useGoTo()

  const scrollToItem = async (activeItem, container) => {
    await nextTick()
    setTimeout(() => {
      if (pending?.container === container) return applyPending()
      // Just brought back to where the reader was: it stays there.
      if (restored?.container === container && !restored.isTaken && Date.now() - restored.since < 2500) return
      const activeVerseItem = document.querySelector(activeItem)
      const scrollContainer = document.querySelector(container)
      // A missing container falls back to the page. On a phone that scrolls
      // the whole screen. Skip it and leave the real containers unchanged.
      if (!activeVerseItem || !scrollContainer) return

      goTo(activeVerseItem, {
        container: scrollContainer,
        offset: -100,
        duration: 300,
        easing: "easeInOutCubic",
      })
    }, 300)
  }

  const scrollToActiveItem = async (activeItem, container) => {
    await scrollToItem(activeItem, container)
  }

  return {
    scrollToActiveItem,
  }
}
