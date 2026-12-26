// Opens, closes and names the tabs of the open session.
import { useRouter } from "vue-router"
import { t } from "@/i18n"
import { expectReturn, leaveNow } from "@/hooks/useWayBack"
import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { useSessionStore } from "@/stores/sessionStore"
import { useTarteelStore } from "@/stores/TarteelStore"

export const tabLabel = (tab) => {
  if (tab.kind === "search") return tab.word
  if (tab.kind === "sura") return `${tab.name || t("سورة {name}", { name: tab.sura })} ${tab.verse}`
  return t("المساعد")
}

export const tabIcon = (tab) =>
  ({ search: "mdi-magnify", sura: "mdi-book-open-outline" })[tab.kind] || "mdi-creation-outline"

export function useSessionTabs() {
  const router = useRouter()
  const app = useStore()
  const data = useDataStore()
  const sessions = useSessionStore()
  const tarteel = useTarteelStore()

  // Back to a tab, exactly as it was left.
  const show = async (tab) => {
    if (tab.kind === "sura") {
      leaveNow()
      app.setActiveSuraTab(tab.view)
      // The page says itself when it is ready to stand where it was left.
      const number = data.getOneQuranFile.find(
        ({ fileName, verseIndex }) => parseInt(fileName, 10) === tab.sura && verseIndex === Number(tab.verse),
      )?.verseNumberToQuran
      if (tab.view === "suraText" && tab.scroll != null) expectReturn("sura-text", { tops: [tab.scroll], state: { leftAt: Number(number) } })
      const query = {}
      if (tab.word) query.tarteel = tab.word
      if (tab.detail) query.detail = "true"
      await router.push({ path: `/sura/${tab.sura}/${tab.verse}`, query })
      return
    }
    if (tab.kind === "search") {
      expectReturn("verses", tab.place)
      return tarteel.showSearch(router, tab)
    }
    await router.push({ name: "ask" })
  }

  const showByKey = (key) => {
    const tab = sessions.tabs.find((item) => item.key === key)
    if (tab && key !== sessions.currentTab) return show(tab)
  }

  const close = async (key) => {
    const index = sessions.tabs.findIndex((item) => item.key === key)
    const wasCurrent = key === sessions.currentTab
    await sessions.closeTab(key)
    if (!wasCurrent) return
    const next = sessions.tabs[index] || sessions.tabs[index - 1]
    if (next) await show(next)
    else await router.push({ name: "home" })
  }

  // Goes on with a session where the reader stopped.
  // `stay`: the reader has gone on to another page meanwhile. It joins the session.
  const resume = async (id, { stay = false } = {}) => {
    const { active } = sessions
    const here = stay && active?.tabs.find(({ key }) => key === sessions.currentTab)
    const session = await sessions.open(id)
    if (here) {
      if (here.kind === "search" && !session.searches.some(({ word }) => word === here.word)) await sessions.recordSearch(here.word)
      if (here.kind === "sura") await sessions.recordOpened({ sura: here.sura, verse: here.verse, name: here.name })
      return sessions.showTab({ ...here })
    }
    const tab = session?.tabs.find((item) => item.key === session.lastTab) || session?.tabs.at(-1)
    if (tab) await show(tab)
    else await router.push({ name: "home" })
  }

  return { show: showByKey, close, resume }
}
