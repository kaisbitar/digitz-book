<template>
  <div class="d-flex flex-column words-list-page">
    <WordsListHeader :selectedTarteel="selectedTarteel" class="words-list-header mb-1 flex-grow-0">
      <div v-if="!smAndDown" class="d-flex ga-2 panel-buttons">
        <v-btn
          v-for="{ key, label, icon } in PANELS"
          :key="key"
          size="small"
          :variant="panels[key] ? 'tonal' : 'text'"
          :prepend-icon="icon"
          :aria-pressed="panels[key]"
          @click="togglePanel(key)"
        >
          {{ label }}
        </v-btn>
      </div>
    </WordsListHeader>

    <NearWords
      v-if="selectedTarteel.near"
      :near="selectedTarteel.near"
      @pick="tarteelStore.requestSearch($event)"
    />

    <!-- The searched word is also the name of a sura. -->
    <v-btn
      v-if="place"
      class="align-self-start mb-2"
      size="small"
      variant="tonal"
      prepend-icon="mdi-book-open-outline"
      :to="{ name: 'sura', params: { suraNumber: place.sura, verseIndex: 1 } }"
    >
      {{ placeTitle(place) }}
    </v-btn>

    <div class="tarteel-overview-overflow flex-grow-1 d-flex flex-column">
      <AutoWordList
        :items="listItems"
        :selected-word="tarteelStore.getSelectedRatl?.word"
        :word="selectedTarteel.inputText"
        :root="selectedTarteel.wordRoot || ''"
        :paginated-items="paginatedItems"
        :verse-count="tarteelStore.getSelectedRatl?.verses?.length || 0"
        :attached="!!tarteelStore.getSelectedRatl?.attached"
        :show-words="panels.words"
        :show-tools="panels.tools"
        :is-group="!!tarteelStore.getSelectedRatl?.isGroup"
        :loose="!!tarteelStore.getSelectedRatl?.loose"
        :marked="tarteelStore.getSelectedRatl?.marked || null"
        :more="tarteelStore.getSelectedRatl?.wider?.verses.length || 0"
        :exact="isPhrase && !!tarteelStore.getSelectedRatl?.exact"
        :targeted-verse-index="targetedVerseIndex"
        :handle-infinite-scroll="handleInfiniteScroll"
        @select="handleWordSelect"
        @more="tarteelStore.setSelectedRatl(tarteelStore.getSelectedRatl.wider)"
        @update:currentWordsList="updateResults"
        @verse-selected="handleSelectedVerse"
      />
    </div>
  </div>
</template>

<script setup>
import { useDisplay } from "vuetify"
import { t } from "@/i18n"
import { watch, nextTick, computed, onMounted, ref } from "vue"
import { useRoute } from "vue-router"
import { useTarteelStore } from "@/stores/TarteelStore"
import { useWindow } from "@/mixins/window"
import { useStore } from "@/stores/appStore"
import { ALL_FORMS, formInVerse } from "@/utils/allForms"
import { withoutVowels } from "@/utils/typedSearch"
import { useDataStore } from "@/stores/dataStore"
import { placeOf } from "@/utils/looseText"
import { placeTitle } from "@/utils/suraUtils"
import NearWords from "@/components/Tarteel/NearWords.vue"

const route = useRoute()
const store = useStore()
const tarteelStore = useTarteelStore()
const { scrollToActiveItem } = useWindow()

const props = defineProps({
  selectedTarteel: {
    type: Object,
    required: true,
  },
  paginatedItems: {
    type: Array,
    default: () => [],
  },
  targetedVerseIndex: {
    type: [String, Number],
    default: 0,
  },
  handleInfiniteScroll: {
    type: Function,
    default: () => {},
  },
})
const emit = defineEmits(["ratl-selected", "verseSelected"])

const dataStore = useDataStore()
const place = computed(() => placeOf(props.selectedTarteel?.inputText, dataStore.getQuranIndex))
const selectedWord = computed(() => tarteelStore.getSelectedRatl?.word || "")
const { smAndDown, width } = useDisplay()
const PANELS = [
  { key: "words", label: t("الكلمات"), icon: "mdi-format-list-bulleted" },
  { key: "tools", label: t("الأدوات"), icon: "mdi-book-alphabet" },
]
// Three columns need a wide window; the reader's own choice stays.
const panels = computed(() => ({ words: true, tools: width.value >= 1200, ...store.getPanels }))
const togglePanel = (key) =>
  store.updatePreferences({ panels: { ...store.getPanels, [key]: !panels.value[key] } })

const isPhrase = computed(() =>
  (props.selectedTarteel?.inputText || "").trim().includes(" "),
)

const currentView = computed(() => route.query.view)
const selectedRatlIndex = computed(() => tarteelStore.selectedRatlIndex)

// The word list needs the root and search term to label its groups
const listItems = computed(() => {
  const items = [...(props.selectedTarteel.results || [])]
  items.wordRoot = props.selectedTarteel.wordRoot
  items.word = props.selectedTarteel.inputText
  return items
})

const handleWordSelect = (ratl) => {
  const index = props.selectedTarteel.results.findIndex(
    (item) => item.word === ratl.word,
  )
  tarteelStore.setSelectedRatl(ratl)
  // All forms together have no place in the list.
  tarteelStore.setSelectedRatlIndex(index >= 0 ? index : null)

  store.setTarget(ratl.verses[0])
}

const handleSelectedVerse = (verse) => {
  // The phrase does not stand there as typed: mark its longest word instead.
  const { marked } = tarteelStore.getSelectedRatl || {}
  if (marked) {
    const [longest] = verse.verseText
      .split(" ")
      .map((word) => (marked.includes(word) ? withoutVowels(word) : withoutVowels(word).replace(/\u0670/g, "")))
      .filter((word, at) => marked.includes(word) || marked.includes(verse.verseText.split(" ")[at]))
      .sort((a, b) => b.length - a.length)
    return emit("verseSelected", { verse, word: longest })
  }
  const word =
    selectedWord.value === ALL_FORMS
      ? formInVerse(props.selectedTarteel.results, verse)
      : selectedWord.value
  emit("verseSelected", { verse, word })
}

const updateResults = (newItems) => {
  props.selectedTarteel.results = [...newItems]
}

const overviewScroll = async () => {
  await nextTick()
  scrollToActiveItem(".active-word-card-item", ".tarteel-overview-overflow")
}

watch(currentView, () => overviewScroll())
watch(selectedRatlIndex, async () => {
  await nextTick()
  overviewScroll()
})

onMounted(overviewScroll)
</script>

<style scoped>
/* Fill the space under the app bar; only the word groups scroll */
.words-list-page {
  height: calc(100dvh - var(--v-layout-top) - 32px);
  overflow: hidden;
}

.words-list-header {
  position: relative;
  z-index: 210;
  pointer-events: none;
}

/* A phone held sideways: the search bar shows the word, the verses need the room. */
@media (max-height: 480px) {
  .words-list-page {
    height: calc(100dvh - var(--v-layout-top) - 16px);
    margin-top: -12px;
  }
  .words-list-header {
    display: none !important;
  }
}

.words-list-header :deep(.header-title) {
  pointer-events: auto;
  cursor: pointer;
}

.panel-buttons {
  pointer-events: auto;
}

.tarteel-overview-overflow {
  min-height: 0;
  overflow: hidden;
}
</style>
