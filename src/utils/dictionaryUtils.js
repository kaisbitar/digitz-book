import { fetchMaqayis, fetchWordMeaning } from "@/api/api.js"
import { useStore } from "@/stores/appStore"
import { rootOf } from "@/utils/roots"

const store = useStore()

export const extractFromDictionnary = (allData) => {
  const lines = allData.split("\n")
  const results = []
  let currentWord = ""
  let currentMeaning = ""
  let currentDictionary = ""

  lines.forEach((line) => {
    line = line.trim()

    if (line && !line.includes("المعنى:") && !line.includes("المعجم:")) {
      if (currentWord === "") {
        currentWord = line
      }
    } else if (line.includes("المعنى:")) {
      currentMeaning = line.replace("المعنى:", "").trim()
    } else if (line.includes("المعجم:")) {
      currentDictionary = line.replace("المعجم:", "").trim()
    }

    if (currentWord && currentMeaning && currentDictionary) {
      results.push({
        word: currentWord,
        meaning: currentMeaning,
        dictionary: currentDictionary,
      })

      currentWord = ""
      currentMeaning = ""
      currentDictionary = ""
    }
  })

  return results
}

const maqayis = new Map()

// The entry of a root in Ibn Faris. null: he has none; { otherSense: true }: his entry
// with these letters means something else; undefined: the server did not answer. Asked
// once per root.
export const fetchIbnFaris = (root) => {
  if (!root) return Promise.resolve(null)
  if (!maqayis.has(root)) {
    const request = fetchMaqayis(import.meta.env.VITE_APP_API_URL, root).catch((error) => {
      maqayis.delete(root)
      console.error("Could not load Ibn Faris on", root, error)
      return undefined
    })
    maqayis.set(root, request)
  }
  return maqayis.get(root)
}
const hasText = (entry) => !!entry?.text

// All dictionaries for a word, kept in the store under `key` when its spelling alone is
// not enough. Ibn Faris is on our own server: he is shown at once, and the others, which
// are read from another website, are added when they come. Asked once at a time.
const asked = new Map()
export const fetchWordData = (word, root = rootOf(word), key = word) => {
  if (!asked.has(key)) {
    const request = loadWordData(key, root).then((answer) => {
      // What did not come is asked for again the next time.
      if (answer.othersFailed || answer.ibnFarisFailed) asked.delete(key)
      return answer
    })
    asked.set(key, request)
  }
  return asked.get(key)
}

const loadWordData = async (word, root) => {
  const others = fetchWordMeaning(import.meta.env.VITE_APP_API_URL, root || word)
    .then((response) => extractFromDictionnary(response?.[0] || ""))
    .catch((error) => {
      console.error("Could not reach the other dictionaries for", word, error)
      return null
    })
  const ibnFaris = await fetchIbnFaris(root)
  const own = hasText(ibnFaris)
    ? [
        {
          word: ibnFaris.root,
          meaning: ibnFaris.text,
          dictionary: `${ibnFaris.title}، ${ibnFaris.author}`,
          isIbnFaris: true,
        },
      ]
    : []
  if (own.length) store.setWordMeaning({ word, meaning: own })
  const found = await others
  store.setWordMeaning({ word, meaning: [...own, ...(found || [])] })
  return {
    ibnFarisFailed: ibnFaris === undefined,
    othersFailed: !found,
    otherSense: !!ibnFaris?.otherSense,
  }
}
