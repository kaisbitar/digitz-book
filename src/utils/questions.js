// A question for the assistant, not words to look for in the text.
const ASKING = /^(?:و?(?:كيف|ماذا|لماذا|هل|متى|أين|اين|كم|لمن|بم|ممّ?|عمّ)|و?ما|من (?:هو|هي|هم|هن|الذي|الذين|يكون)|(?:أي|اي) \S+) \S/
export const isQuestion = (text) => {
  const typed = String(text || "").trim()
  return /[؟?]/.test(typed) ? /\S\s+\S/.test(typed) : ASKING.test(typed) || /^(?:what|why|who|how|where|when|which|does|is|are)\s+\S+\s+\S/i.test(typed)
}
// The server's default limit (AI_MAX_QUESTION_CHARS).
export const MAX_QUESTION = 1000
