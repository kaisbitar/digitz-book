// A place in the text that is open beside something else: `at=2:255` or `at=2:255-257` in
// the address. So Back closes it, and a link leads to the same picture.
const PATTERN = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/

export const readAt = (value) => {
  const [, sura, from, to = from] = String(value || "").match(PATTERN) || []
  if (!sura || +sura < 1 || +sura > 114 || +from < 1) return null
  return { sura: +sura, from: +from, to: Math.max(+from, +to) }
}
export const writeAt = ({ sura, from, to = from }) => `${sura}:${from}${to > from ? `-${to}` : ""}`
