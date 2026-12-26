// The title of the browser tab, a bookmark and the history: what is on the page.
import { computed, watch } from "vue"
import { useRoute } from "vue-router"
import { t } from "@/i18n"
import { useDataStore } from "@/stores/dataStore"
import { pageTitle } from "@/utils/pageTitle"

export function usePageTitle() {
  const route = useRoute()
  const dataStore = useDataStore()

  const page = computed(() => (route.name === "home" ? "" : pageTitle(route, dataStore.getQuranIndex)))
  watch(
    page,
    (title) => (document.title = title ? `${title} · ${t("رُسُلْ")}` : t("رُسُلْ")),
    { immediate: true },
  )
}
