import { nextTick } from "vue"
import { useGoTo } from "vuetify"

// A place to return to instead of the active verse: { container, top }. The
// page scrolls to its verse as it opens, so this has to win over that.
let pending = null
const applyPending = () => {
  const element = document.querySelector(pending.container)
  if (element) element.scrollTop = pending.top
}
export const restoreScroll = (container, top) => {
  const mine = { container, top }
  pending = mine
  setTimeout(() => pending === mine && applyPending(), 350)
  setTimeout(() => {
    if (pending !== mine) return
    applyPending()
    pending = null
  }, 900)
}

// Something that uses the keyboard itself: a field, a button, a menu or a dialog.
export const isControl = (element) =>
  !!element?.closest?.("input, textarea, select, button, a, [contenteditable], [role=button], .v-overlay")

export function useWindow(elementRef) {
  const goTo = useGoTo()

  const scrollToItem = async (activeItem, container) => {
    await nextTick()
    setTimeout(() => {
      if (pending?.container === container) return applyPending()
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
