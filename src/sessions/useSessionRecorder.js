// Writes down what the reader does. Called once, in App.vue. It only watches:
// searching and reading do not know about sessions.
import { onMounted, onUnmounted, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { placeOnScreen } from "@/hooks/useWayBack"
import { sessionStorageAdapter } from "@/sessions/storage"
import { useStore } from "@/stores/appStore"
import { useAssistantStore } from "@/stores/assistantStore"
import { LOGIN_KEY, useAuthStore } from "@/stores/authStore"
import { NOTES_KEY, useNotesStore } from "@/stores/notesStore"
import { useSessionStore } from "@/stores/sessionStore"
import { useTarteelStore } from "@/stores/TarteelStore"

// Changing the sura changes the address and the target one after the other.
const SETTLE = 150
// Results that appear while typing count once the reader stays with them.
const TYPING_SETTLE = 2500
const ACTIVITY = ["pointerdown", "pointermove", "keydown", "wheel", "touchmove"]

export const SURA_SCROLLER = ".sura-text-container"

export function useSessionRecorder() {
  const route = useRoute()
  const router = useRouter()
  const app = useStore()
  const assistant = useAssistantStore()
  const auth = useAuthStore()
  const notes = useNotesStore()
  const sessions = useSessionStore()
  const tarteel = useTarteelStore()

  // Before any page loads its session.
  sessionStorageAdapter.setOwner(auth.email)
  notes.adopt()

  // The word saved from the search being typed now: { draftId, word }.
  let typed = null
  let typingTimer = null
  let placeTimer = null
  // How far the sura on screen is scrolled, kept until its tab is saved.
  let scroll = null

  const rememberScroll = () => {
    const tab = sessions.tabs.find((item) => item.key === sessions.currentTab)
    if (tab?.kind === "sura" && scroll !== null) tab.scroll = Math.round(scroll)
    if (tab?.kind === "search") tab.place = placeOnScreen("verses") || tab.place
    scroll = null
  }

  const recordDraft = async () => {
    const draft = tarteel.storedTarteels.find((item) => item.id === tarteel.draftId)
    const word = draft?.inputText?.trim()
    if (!word || !draft.results?.length) return
    const same = typed?.draftId === draft.id
    if (same && typed.word === word) return
    const replaces = same && (word.startsWith(typed.word) || typed.word.startsWith(word)) ? typed.word : null
    typed = { draftId: draft.id, word }
    await sessions.recordSearch(word, replaces)
  }

  tarteel.$onAction(({ name }) => {
    if (name !== "commitDraft") return
    clearTimeout(typingTimer)
    // A tab that runs its search again is not a new search.
    if (!tarteel.restoring) recordDraft()
    recordPlaceSoon()
  })

  const suraTab = async () => {
    const sura = Number(app.target.suraNumber)
    const verse = Number(app.target.verseIndex) || 1
    if (!sura) return null
    const name = app.target.suraName
    await sessions.recordOpened({ sura, verse, name })
    return {
      kind: "sura",
      sura,
      verse,
      name,
      view: app.activeSuraTab,
      word: app.target.tarteel || "",
      detail: !!route.query.detail,
    }
  }

  const searchTab = async () => {
    const word = tarteel.getSelectedTarteel?.inputText?.trim()
    if (!route.query.view || !word) return null
    // Still being typed.
    if (tarteel.draftId && (typed?.draftId !== tarteel.draftId || typed.word !== word)) return null
    // Results still loading for this address.
    if (route.query.q && String(route.query.q).trim() !== word) return null
    if (!sessions.active?.searches.some((s) => s.word === word)) await sessions.recordSearch(word)
    return { kind: "search", word, view: route.query.view, form: String(route.query.form || ""), marks: !!route.query.marks }
  }

  const recordPlace = async () => {
    if (!sessions.loaded) return
    const tab =
      route.name === "sura" ? await suraTab()
      : route.name === "tarteel" ? await searchTab()
      : route.name === "ask" && assistant.messages.length ? { kind: "ask" }
      : null
    await sessions.showTab(tab)
  }

  const recordPlaceSoon = () => {
    clearTimeout(placeTimer)
    placeTimer = setTimeout(recordPlace, SETTLE)
  }

  watch(
    () => [
      sessions.loaded,
      route.fullPath,
      app.target.fileName,
      app.target.verseIndex,
      app.activeSuraTab,
      tarteel.selectedTarteelId,
    ],
    recordPlaceSoon,
  )

  watch(
    () => [tarteel.draftId, tarteel.getSelectedTarteel?.inputText],
    () => {
      clearTimeout(typingTimer)
      if (!tarteel.draftId) return
      typingTimer = setTimeout(async () => {
        if (route.name !== "tarteel" || !tarteel.draftId) return
        await recordDraft()
        const word = tarteel.getSelectedTarteel?.inputText?.trim()
        if (typed?.word === word) await sessions.showTab({ kind: "search", word, view: "list", form: "", marks: !!route.query.marks })
      }, TYPING_SETTLE)
    },
  )

  watch(
    () => [assistant.messages.length, assistant.loading],
    async () => {
      if (!sessions.loaded) return
      await sessions.saveChat()
      if (route.name === "ask") recordPlaceSoon()
    },
  )

  watch(
    () => auth.email,
    async (email) => {
      notes.adopt()
      await sessions.changeOwner(email)
      recordPlaceSoon()
    },
  )
  // Another tab of the browser has logged in or written a note.
  const onLogin = ({ key }) => {
    if (key === LOGIN_KEY) auth.$hydrate()
    if (key === NOTES_KEY) notes.refresh()
  }

  let touchedAt = 0
  const onActivity = () => {
    if (!sessions.loaded || Date.now() - touchedAt < 1000) return
    touchedAt = Date.now()
    // After a pause a new session begins with what is on screen.
    sessions.touch({ isReading: route.name === "ask" && assistant.messages.length > 0 }).then((isNew) => isNew && recordPlaceSoon())
  }
  const onScroll = (event) => {
    if (!event.target.matches?.(SURA_SCROLLER)) return
    scroll = event.target.scrollTop
  }
  const onHide = () => {
    if (document.visibilityState !== "hidden") return
    rememberScroll()
    sessions.save()
  }

  let stopListening
  const stopGuard = router.beforeEach(rememberScroll)
  onMounted(() => {
    ACTIVITY.forEach((name) => window.addEventListener(name, onActivity, { passive: true }))
    document.addEventListener("scroll", onScroll, { capture: true, passive: true })
    document.addEventListener("visibilitychange", onHide)
    stopListening = sessionStorageAdapter.onChange(() => sessions.refresh())
    window.addEventListener("storage", onLogin)
    sessions.load()
    auth.check()
  })
  onUnmounted(() => {
    ACTIVITY.forEach((name) => window.removeEventListener(name, onActivity))
    document.removeEventListener("scroll", onScroll, { capture: true })
    document.removeEventListener("visibilitychange", onHide)
    window.removeEventListener("storage", onLogin)
    stopListening?.()
    stopGuard()
  })
}
