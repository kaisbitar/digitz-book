// Finds the word under a screen point inside a verse, without changing the
// text: the sura text has no element per word, and must keep its layout.
const caretAt = (x, y) => {
  if (document.caretPositionFromPoint) {
    const position = document.caretPositionFromPoint(x, y)
    return position && { node: position.offsetNode, offset: position.offset }
  }
  const range = document.caretRangeFromPoint?.(x, y)
  return range && { node: range.startContainer, offset: range.startOffset }
}

const GAP = 12

// A range over characters of an element, across highlighted parts.
const rangeOf = (element, start, end) => {
  const range = document.createRange()
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  let passed = 0
  let started = false
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const next = passed + node.length
    if (!started && start < next) {
      range.setStart(node, start - passed)
      started = true
    }
    if (started && end <= next) {
      range.setEnd(node, end - passed)
      return range
    }
    passed = next
  }
  return null
}

export const wordAtPoint = (x, y, selector = ".verse-content") => {
  const caret = caretAt(x, y)
  if (!caret || caret.node?.nodeType !== Node.TEXT_NODE) return null
  const verse = caret.node.parentElement?.closest(selector)
  if (!verse) return null

  // Offset in the whole verse, so highlighted parts of a word still count.
  const before = document.createRange()
  before.setStart(verse, 0)
  before.setEnd(caret.node, caret.offset)
  const text = verse.textContent
  let start = before.toString().length
  let end = start
  while (start > 0 && !/\s/.test(text[start - 1])) start--
  while (end < text.length && !/\s/.test(text[end])) end++
  const word = text.slice(start, end).trim()
  const range = word && rangeOf(verse, start, end)
  if (!range) return null

  // The caret snaps to the nearest text, however far: the point must be on the
  // word, or in the gap beside it, which is wide in a justified line.
  const rect = [...range.getClientRects()].find(
    (box) =>
      x >= box.left - GAP && x <= box.right + GAP && y >= box.top - 8 && y <= box.bottom + 8,
  )
  return rect ? { word, verse, range, rect } : null
}

// Marks the chosen word without touching the text (CSS Custom Highlight API).
export const highlightWord = (range) => {
  if (!window.CSS?.highlights) return
  if (!range) return CSS.highlights.delete("chosen-word")
  CSS.highlights.set("chosen-word", new window.Highlight(range))
}
