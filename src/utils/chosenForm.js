// Which form of the results is shown, and how the address names it, so that Back, a
// reload, a tab of the session and a shared link all show the same:
//   رحمت   one form
//   رحمة~  the line that holds رحمة, ورحمة and برحمة together
//   *      all forms of the root
//   +      a phrase, also where a letter is attached to it
// Nothing: the form nearest to what was typed.
import { ALL_FORMS, allForms } from "@/utils/allForms"
import { formGroups, wholeGroup } from "@/utils/formGroups"
import { nearestForm } from "@/utils/searchText"

const bare = (word) => word.replace(/[\u064B-\u0652\u0670]/g, "")
const GROUP = "~"
const WIDER = "+"

export const formKey = (item) => {
  if (!item) return ""
  if (item.isWider) return WIDER
  return item.isGroup ? `${item.word}${GROUP}` : item.word
}

// The words of the root, or the phrases beside the typed one: what the list shows.
export const listedForms = (results = []) =>
  ["exact", "root", "attached"].flatMap((group) => results.filter((item) => (item.group || "exact") === group))

// The form that opens for a typed word. If the text has it only with something in front of
// it, no single one of those forms is what was meant: ليل is the night of اليل, باليل and
// ليلا together, and not the one verse with بليل.
const formToOpen = (results, typed, root) => {
  const at = nearestForm(results, typed)
  // Only its root stands in the text: فلاح opens all of فلح.
  if (at < 0 && root && !/\s/.test(typed) && listedForms(results).length) return allForms(results) || listedForms(results)[0]
  const nearest = results[Math.max(0, at)] || null
  if (!nearest || !root || !typed || /[\u064B-\u0652\s]/.test(typed)) return nearest
  // سراجا counts as سراج, and so does the سرٰجا of another verse.
  const isWithEnding = nearest.word === `${typed}ا`
  if ((nearest.group === "exact" && !isWithEnding) || bare(nearest.word) === bare(typed)) return nearest
  const line = formGroups(listedForms(results), root).find(({ items }) => items.includes(nearest))
  return line?.items.length > 1 ? wholeGroup(line) : nearest
}

// { item, isDefault }: the form for a key, and whether it is the one that opens anyway.
export const findForm = (results = [], key = "", { typed = "", root = "" } = {}) => {
  const first = formToOpen(results, typed, root)
  let item = null
  if (key === ALL_FORMS) item = allForms(results)
  else if (key === WIDER) item = first?.wider || null
  else if (key.endsWith(GROUP)) {
    const name = key.slice(0, -GROUP.length)
    const group = formGroups(listedForms(results), root || "").find((line) => line.key === name && line.items.length > 1)
    item = group ? wholeGroup(group) : null
  } else if (key) {
    // A form with vowels, named by a search with تشكيل: here it can be listed without.
    item = results.find(({ word }) => word === key) || results.find(({ word }) => bare(word) === bare(key)) || null
  }
  return { item: item || first, isDefault: !item || formKey(item) === formKey(first) }
}
