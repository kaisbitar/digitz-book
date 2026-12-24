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

// `key`: under what the meaning is kept, when the spelling alone is not enough.
export const fetchWordData = async (word, root = rootOf(word), key = word) => {
  await fetchWordMeaningData(key, root)
}

export const fetchWordRoot = async (word) => rootOf(word)

const maqayis = new Map()

// The entry of a root in Ibn Faris, or null. Asked once per root.
export const fetchIbnFaris = (root) => {
  if (!root) return Promise.resolve(null)
  if (!maqayis.has(root)) {
    const request = fetchMaqayis(import.meta.env.VITE_APP_API_URL, root).catch((error) => {
      maqayis.delete(root)
      console.error("Could not load Ibn Faris on", root, error)
      return null
    })
    maqayis.set(root, request)
  }
  return maqayis.get(root)
}

// All dictionaries for a word. Ibn Faris comes first, and stays when the others
// cannot be reached.
export const fetchWordMeaningData = async (word, wordRoot) => {
  const appApi = import.meta.env.VITE_APP_API_URL
  const [ibnFaris, others] = await Promise.all([
    fetchIbnFaris(wordRoot),
    // Without a known root, the word itself: not "null".
    fetchWordMeaning(appApi, wordRoot || word)
      .then((response) => extractFromDictionnary(response?.[0] || ""))
      .catch((error) => error),
  ])
  if (others instanceof Error && !ibnFaris) throw others

  const meaning = others instanceof Error ? [] : others
  if (ibnFaris) {
    meaning.unshift({
      word: ibnFaris.root,
      meaning: ibnFaris.text,
      dictionary: `${ibnFaris.title}، ${ibnFaris.author}`,
      isIbnFaris: true,
    })
  }
  store.setWordMeaning({ word, meaning })
  return meaning
}
