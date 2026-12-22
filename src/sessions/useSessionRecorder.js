// Saves the open session as the reader works. Called once, in App.vue. It only
// watches: searching and reading do not know about sessions.
import { onMounted, onUnmounted, watch } from "vue"
import { useRoute } from "vue-router"
import { useStore } from "@/stores/appStore"
import { useAssistantStore } from "@/stores/assistantStore"
import { useSessionStore } from "@/stores/sessionStore"
import { useTarteelStore } from "@/stores/TarteelStore"

// Pages a session can return to.
const PLACES = ["sura", "tarteel", "ask", "tafsiri", "word-value", "sura-analysis", "quran-sound", "duality-test"]

export function useSessionRecorder() {
  const route = useRoute()
  const app = useStore()
  const assistant = useAssistantStore()
  const sessions = useSessionStore()
  const tarteel = useTarteelStore()

  // The last word searched is part of the place.
  let lastSearch = null

  tarteel.$onAction(({ name }) => {
    if (name !== "commitDraft") return
    const draft = tarteel.storedTarteels.find((item) => item.id === tarteel.draftId)
    const word = draft?.inputText?.trim()
    if (!word) return
    lastSearch = word
    sessions.recordSearch(word)
    recordPlace()
  })

  const recordPlace = () => {
    if (!sessions.active || !PLACES.includes(route.name)) return
    const place = {
      name: route.name,
      path: route.fullPath,
      search: lastSearch ?? sessions.active.place?.search ?? null,
    }
    if (route.name === "sura") {
      const sura = Number(app.target.suraNumber)
      const verse = Number(app.target.verseIndex) || 1
      if (!sura) return
      place.path = `/sura/${sura}/${verse}`
      place.tab = app.activeSuraTab
      sessions.recordOpened(sura, verse)
    }
    sessions.recordPlace(place)
  }

  watch(
    () => [route.fullPath, app.target.fileName, app.target.verseIndex, app.activeSuraTab],
    recordPlace,
  )
  watch(
    () => [assistant.messages.length, assistant.loading],
    () => sessions.saveChat(),
  )
  // A session opened or started while on a page takes that page as its place.
  watch(
    () => sessions.activeId,
    () => (lastSearch = null),
  )

  const onStorage = (event) => {
    if (event.key === "RusulSessions") sessions.refresh()
  }
  onMounted(() => {
    window.addEventListener("storage", onStorage)
    sessions.load()
  })
  onUnmounted(() => window.removeEventListener("storage", onStorage))
}
