// The title of the browser tab, a bookmark and the history: what is on the page.
import { computed, watch } from "vue"
import { useRoute } from "vue-router"
import { t } from "@/i18n"
import { useDataStore } from "@/stores/dataStore"
import { suraTitle } from "@/utils/suraUtils"

const PAGES = {
  tarteel: "ترتيل",
  bawabat: "بوابات",
  ask: "اسأل",
  sessions: "الجلسات",
  tafsiri: "تدبري",
  "word-value": "قيمة الكلمات",
  "sura-analysis": "تحليل السورة",
  "quran-sound": "صوت القرآن",
  "duality-test": "الثنائية",
  Login: "تسجيل الدخول",
}

export function usePageTitle() {
  const route = useRoute()
  const dataStore = useDataStore()

  const page = computed(() => {
    const { name, params, query } = route
    if (name === "sura") {
      const sura = dataStore.getQuranIndex?.[Number(params.suraNumber) || 0]
      if (!sura) return ""
      return Number(params.suraNumber)
        ? `${suraTitle(sura.suraName)} ${params.verseIndex || 1}`
        : suraTitle(sura.suraName)
    }
    if (name === "tarteel" && query.q) return String(query.q)
    return PAGES[name] ? t(PAGES[name]) : ""
  })
  watch(
    page,
    (title) => (document.title = title ? `${title} · ${t("رُسُلْ")}` : t("رُسُلْ")),
    { immediate: true },
  )
}
