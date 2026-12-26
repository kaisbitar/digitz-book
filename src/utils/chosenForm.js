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

// { item, isDefault }: the form for a key, and whether it is the one that opens anyway.
export const findForm = (results = [], key = "", { typed = "", root = "" } = {}) => {
  const first = results[Math.max(0, nearestForm(results, typed))] || null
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
  return { item: item || first, isDefault: !item || item === first }
}
