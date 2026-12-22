// An answer is plain text with verse references [[2:255]] and links. It is
// rendered piece by piece, never as HTML.
const PIECE = /\[\[(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?\]\]|\[([^\]\n]+)\]\((https?:[^\s)]+)\)|(https?:\/\/[^\s)\]»"<]+[^\s)\]»"<.,،؛;:])/g

export const answerSegments = (text) => {
  const plain = String(text || "").replace(/\*\*|^#+ /gm, "")
  const segments = []
  let from = 0
  for (const match of plain.matchAll(PIECE)) {
    const [all, sura, verse, last, label, url, bare] = match
    if (match.index > from) segments.push({ type: "text", text: plain.slice(from, match.index) })
    if (sura) {
      segments.push({
        type: "ref",
        sura: Number(sura),
        from: Number(verse),
        to: Number(last || verse),
      })
    } else {
      segments.push({ type: "link", url: url || bare, text: label || bare })
    }
    from = match.index + all.length
  }
  if (from < plain.length) segments.push({ type: "text", text: plain.slice(from) })
  return segments
}
