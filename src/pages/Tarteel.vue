<template>
  <v-container fluid class="px-2" :class="{ 'main-column': !hasView }">
    <!-- Home: letters chart with the search history on top of it -->
    <div
      v-if="!hasView"
      class="position-relative chart-history-page"
    >
      <div class="position-absolute w-100 h-100 chart-layer">
        <LettersChart :letter="liveLetter || ''" fill />
      </div>
      <v-row v-if="historyItems.length" class="history-layer position-relative mt-0 mx-0">
        <v-col cols="12" md="5" class="history-layer">
          <SearchHistory
            class="history-card"
            :items="historyItems"
            @select="openHistoryItem"
            @remove="removeHistoryItem"
          />
        </v-col>
      </v-row>
    </div>

    <NoResults
      v-else-if="missing"
      :word="missing.word"
      :suggestions="missing.suggestions"
      :nowhere="missing.nowhere"
      @pick="tarteelStore.requestSearch($event)"
    />

    <v-progress-linear
      v-else-if="tarteelStore.searching || !selectedTarteel?.results"
      indeterminate
      color="primary"
      :aria-label="t('بحث')"
    />

    <WordsList
      v-else
      :selectedTarteel="selectedTarteel"
      :paginatedItems="paginatedItems"
      :targetedVerseIndex="targetedVerseIndex"
      :handleInfiniteScroll="handleInfiniteScroll"
      @verseSelected="({ verse, word }) => handleSelectedVerse(verse, word)"
      @reach="reach"
    />
  </v-container>
</template>

<script setup>
import { computed, defineAsyncComponent, nextTick, watch } from "vue"
import { t } from "@/i18n"
import { useStore } from "@/stores/appStore"
import { useRouter, useRoute } from "vue-router"
import { useTarteelStore } from "@/stores/TarteelStore"
import { useIndexedPagination } from "@/hooks/useIndexedPagination"
import { useReturn } from "@/hooks/useWayBack"
import WordsList from "@/components/Tarteel/WordsList.vue"
import SearchHistory from "@/components/SearchHistory.vue"
import NoResults from "@/components/Tarteel/NoResults.vue"

// The chart library is large, and most visits never see a chart.
const LettersChart = defineAsyncComponent(() => import("@/components/LettersChart.vue"))

const tarteelStore = useTarteelStore()
const router = useRouter()
const route = useRoute()
const store = useStore()

// With a word in the address its results are shown, or waited for while the text is
// still loading. Without one: the chart, with the earlier searches on top of it.
const hasView = computed(() => !!route.query.view && !!route.query.q)
// The address asks for a word that was not found.
const missing = computed(() => {
  const { missing } = tarteelStore
  return missing && missing.word === String(route.query.q || "").trim() ? missing : null
})

const ratl = computed(() => tarteelStore.getSelectedRatl)
const selectedTarteel = computed(() => {
  return tarteelStore.getStoredTarteels.find(
    (tarteel) => tarteel.id === tarteelStore.getSelectedTarteelId,
  )
})

// The verse the reader went to from this list, and comes back from.
const targetedVerseIndex = computed(() => (store.getTarget?.tarteel ? store.getTarget.verseNumberToQuran : 0))

// Newest search first, one row per word
const historyItems = computed(() => {
  const seen = new Set()
  const unique = []
  for (const item of [...tarteelStore.getStoredTarteels].reverse()) {
    const key = (item.inputText || "").trim()
    if (!key || seen.has(key)) continue
    seen.add(key)
    unique.push(item)
  }
  return unique
})

const liveLetter = computed(() => tarteelStore.liveLetter)

const openHistoryItem = (item) => {
  document.activeElement?.blur?.()
  tarteelStore.showSearch(router, { word: (item.inputText || "").trim(), marks: item.marks })
}

const removeHistoryItem = (item) => {
  const key = (item.inputText || "").trim()
  const ids = tarteelStore.getStoredTarteels
    .filter((entry) => (entry.inputText || "").trim() === key)
    .map((entry) => entry.id)
  ids.forEach((id) => tarteelStore.removeTarteelItem(id))
}

const { paginatedItems, handleInfiniteScroll, currentPage } =
  useIndexedPagination(
    computed(() => ratl.value?.verses || []),
    targetedVerseIndex,
  )

// Back to a list of verses: as many of them, and at the same place. The search may
// have to run again first.
const isShown = () =>
  !!ratl.value?.verses?.length && (selectedTarteel.value?.inputText || "").trim() === String(route.query.q || "").trim()
const until = (isTrue) =>
  new Promise((resolve) => {
    if (isTrue()) return resolve()
    const stop = watch(isTrue, (now) => {
      if (!now) return
      stop()
      resolve()
    })
  })
useReturn("verses", {
  page: "tarteel",
  scroll: [".verses-tile .pill-group-overflow"],
  state: { pages: currentPage },
  settle: async ({ pages }) => {
    await until(isShown)
    await nextTick()
    await loadPages(pages)
  },
})
// Some at a time: two thousand verses at once would stop a phone.
const PAGES_AT_ONCE = 8
const loadPages = async (wanted) => {
  const list = ratl.value
  while (currentPage.value < wanted && ratl.value === list) {
    currentPage.value = Math.min(wanted, currentPage.value + PAGES_AT_ONCE)
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))
  }
}

// To a verse further down in the list.
const reach = async (verse) => {
  const at = ratl.value.verses.findIndex((item) => item.verseNumberToQuran === verse.verseNumberToQuran)
  if (at < 0) return
  await loadPages(Math.floor(at / 10) + 1)
  await nextTick()
  document
    .querySelectorAll(".verses-tile .verse-card-item")
    [at]?.scrollIntoView({ block: "start", behavior: "smooth" })
}

const handleSelectedVerse = (verse, tarteel) => {
  store.setActiveSuraTab("suraText")
  store.setTarget({
    ...verse,
    tarteel,
  })
  router.push({
    path: `/sura/${parseInt(verse.fileName, 10)}/${
      verse.verseIndex
    }`,
    query: tarteel ? { tarteel } : {},
  })
}
</script>

<style scoped>
/* Fill the space under the app bar; the chart sits behind the history list */
.chart-history-page {
  height: calc(100dvh - var(--v-layout-top) - 32px);
}
.chart-layer {
  top: 0;
  left: 0;
  opacity: 0.85;
}
.history-layer {
  pointer-events: none;
}
.history-card {
  pointer-events: auto;
}
</style>
