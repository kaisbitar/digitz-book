// The menu, sheet or window that lies on top of the page. It closes here as it does with
// Escape, so one that must be answered stays.
const NOT_A_WINDOW = ":not(.v-tooltip):not(.v-snackbar)"
export const topWindow = () => [...document.querySelectorAll(`.v-overlay--active${NOT_A_WINDOW} > .v-overlay__content`)].at(-1)

// The words the search offers while typing are no window of their own beside a mouse: there
// Back leads to the earlier page. On a phone they cover it.
const isPassing = (open) => open.classList.contains("search-list") && window.matchMedia("(hover: hover)").matches

export const closeTopWindow = () => {
  const open = topWindow()
  if (!open || isPassing(open)) return false
  open.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
  return true
}

// Safari on a phone reports a tap as a click only on what looks clickable, and a menu
// closes by a click beside it. A tap there that brings no click closes it all the same.
const NO_CLICK_AFTER = 350
const MOVED = 10
export const closeByTapBeside = () => {
  let start = null
  let clickedAt = 0
  document.addEventListener("click", () => (clickedAt = Date.now()), true)
  document.addEventListener(
    "touchstart",
    ({ touches, target }) => {
      const window = touches.length === 1 && topWindow()
      start = window && !target.closest?.(".v-overlay__content") ? { window, x: touches[0].clientX, y: touches[0].clientY } : null
    },
    { capture: true, passive: true },
  )
  document.addEventListener(
    "touchend",
    ({ changedTouches }) => {
      const from = start
      start = null
      if (!from || Math.hypot(changedTouches[0].clientX - from.x, changedTouches[0].clientY - from.y) > MOVED) return
      const endedAt = Date.now()
      setTimeout(() => clickedAt < endedAt && topWindow() === from.window && closeTopWindow(), NO_CLICK_AFTER)
    },
    { capture: true, passive: true },
  )
}
