<template>
  <v-container
    fluid
    class="px-2"
    :class="{ 'main-column': route.query.view !== 'list' }"
  >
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
            :selected-id="tarteelStore.getSelectedTarteelId"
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
      @pick="tarteelStore.requestSearch($event)"
    />

    <v-progress-linear
      v-else-if="tarteelStore.searching || !selectedTarteel?.results"
      indeterminate
      color="primary"
      :aria-label="t('بحث')"
    />

    <!-- ?view= is present: list / overview / verses of the searched word -->
    <template v-else>
      <component
        :is="currentView"
        :selectedTarteel="selectedTarteel"
        :ratl="ratl"
        :isWordMeaningOpen="isWordMeaningOpen"
        :isUserNoteOpen="isUserNoteOpen"
        :paginatedItems="paginatedItems"
        :targetedVerseIndex="targetedVerseIndex"
        :handleInfiniteScroll="handleInfiniteScroll"
        @ratl-selected="showDetail"
        @update:isWordMeaningOpen="isWordMeaningOpen = $event"
        @update:isUserNoteOpen="isUserNoteOpen = $event"
        @verseSelected="({ verse, word }) => handleSelectedVerse(verse, word)"
      />
      <UserNote
        v-model="isUserNoteOpen"
        :word="ratlData.word"
        :verses="ratlData.verses"
      />
    </template>
  </v-container>
</template>

<script setup>
import { ref, computed, defineAsyncComponent, onMounted, nextTick, watch } from "vue"
import { t } from "@/i18n"
import { useStore } from "@/stores/appStore"
import { useRouter, useRoute } from "vue-router"
import { useTarteelStore } from "@/stores/TarteelStore"
import { useWindow } from "@/mixins/window"
import { useIndexedPagination } from "@/hooks/useIndexedPagination"
import WordsOverview from "@/components/Tarteel/WordsOverview.vue"
import WordsList from "@/components/Tarteel/WordsList.vue"
import WordVerses from "@/components/Tarteel/WordVerses.vue"
import SearchHistory from "@/components/SearchHistory.vue"
import NoResults from "@/components/Tarteel/NoResults.vue"

// The chart library is large, and most visits never see a chart.
const LettersChart = defineAsyncComponent(() => import("@/components/LettersChart.vue"))

const tarteelStore = useTarteelStore()
const router = useRouter()
const route = useRoute()
const store = useStore()

const VIEW_TYPES = {
  OVERVIEW: "overview",
  LIST: "list",
  DETAIL: "detail",
}

// No ?view= → chart home. ?view=list|overview|detail → results view.
const hasView = computed(
  () =>
    !!route.query.view &&
    // With a word in the address there is something to wait for, also while the
    // text is still loading.
    (!!route.query.q || !!selectedTarteel.value || tarteelStore.searching || !!missing.value),
)
// The address asks for a word that was not found.
const missing = computed(() => {
  const { missing } = tarteelStore
  return missing && missing.word === String(route.query.q || "").trim() ? missing : null
})

const currentView = computed(() => {
  const view = route.query.view || VIEW_TYPES.LIST

  return {
    [VIEW_TYPES.OVERVIEW]: WordsOverview,
    [VIEW_TYPES.LIST]: WordsList,
    [VIEW_TYPES.DETAIL]: WordVerses,
  }[view] || WordsList
})

const isUserNoteOpen = ref(false)
const isWordMeaningOpen = ref(false)

const ratl = computed(() => tarteelStore.getSelectedRatl)
const selectedTarteel = computed(() => {
  return tarteelStore.getStoredTarteels.find(
    (tarteel) => tarteel.id === tarteelStore.getSelectedTarteelId,
  )
})

const ratlData = computed(() => {
  if (!ratl.value)
    return {
      word: "",
      versesCount: 0,
      count: 0,
      verses: [],
    }

  return {
    word: ratl.value.word || "",
    versesCount: ratl.value.verses?.length || 0,
    count: ratl.value.count || 0,
    verses: ratl.value.verses || [],
  }
})

const targetedVerseIndex = computed(() => store.getTarget?.verseNumberToQuran)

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
  tarteelStore.showSearch(router, { word: (item.inputText || "").trim() })
}

const removeHistoryItem = (item) => {
  const key = (item.inputText || "").trim()
  const ids = tarteelStore.getStoredTarteels
    .filter((entry) => (entry.inputText || "").trim() === key)
    .map((entry) => entry.id)
  ids.forEach((id) => tarteelStore.removeTarteelItem(id))
  const selected = tarteelStore.getSelectedTarteel
  tarteelStore.setSelectedRatl(selected?.results?.[0] ?? null)
  tarteelStore.setSelectedRatlIndex(selected ? 0 : null)
}

const { paginatedItems, handleInfiniteScroll, isLoading } =
  useIndexedPagination(
    computed(() => ratl.value?.verses || []),
    targetedVerseIndex,
  )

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

const { scrollToActiveItem } = useWindow()

const handleScrolling = () => {
  scrollToActiveItem(".active-verse-text", ".tarteel-container")
}

watch(
  () => ratl.value,
  () => {
    handleScrolling()
  },
)

onMounted(async () => {
  await nextTick()
  handleScrolling()
})

const showDetail = () => {
  router.push({ query: { ...route.query, view: VIEW_TYPES.DETAIL } })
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
.tarteel-board-overflow {
  height: calc(100vh - 230px);
  overflow: auto;
}
.fixed-height {
  height: 94px;
  overflow: hidden;
}
.tarteel-meaning-overflow {
  height: calc(50vh - 100px);
  overflow: auto;
}
</style>
