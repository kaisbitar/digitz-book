<template>
  <SuraHeader
    class="mb-2 mt-n3"
    :search="inputText"
    :placeholderText="t('سورة {name}', { name: suraName })"
    :badgeContent="badgeContent"
    :inputIndex="inputIndex"
    @update:search="onInput"
    @enter="onEnter"
    @navigate-up="handleClickUp"
    @navigate-down="handleClickDown"
  />

  <v-window
    v-model="activeTab"
    :class="activeTab === 'suraText' ? 'sura-text-visible' : 'input-visible'"
    :touch="false"
  >
    <v-window-item value="suraText" @before-enter="scrollToActiveVerse">
      <SuraText
        ref="suraTextRef"
        :inputText="inputText"
        :versesBasics="versesBasics"
        @verseSelected="onVerseSelected"
      />
    </v-window-item>

    <v-window-item value="versesTab" @before-enter="scrollToActiveVerse">
      <AppTableToggle class="table-toggle-container" />
      <VersesOverview
        class="px-sm-3"
        ref="VersesOverviewRef"
        :verses="versesBasics"
        :versesInputText="inputText"
        @verseSelected="onVerseSelected"
      />
    </v-window-item>

    <v-window-item value="letters">
      <SuraLetters :verses="versesBasics" :word="inputText" />
    </v-window-item>

    <v-window-item value="frequency">
      <SuraFrequency
        class="mt-2 mb-n2"
        :verses="versesBasics"
        :chartFreqSeries="chartFreqSeries"
        :versesBasics="versesBasics"
      />
    </v-window-item>

    <v-window-item value="hums">
      <SuraHums class="px-sm-3" :verses="versesBasics" />
    </v-window-item>
  </v-window>

  <!-- Sura tab bar pinned to the bottom of the sura column -->
  <div class="sura-tabs-bar">
    <AppTabs
      :tabs="tabs"
      :activeTab="activeTab"
      @update:activeTab="updateActiveTab"
    />
  </div>
</template>

<script setup>
import { t } from "@/i18n"
import { useWindow } from "@/mixins/window"
import { useStore } from "@/stores/appStore"
import { useRoute } from "vue-router"
import { useHideOnScroll } from "@/hooks/useHideOnScroll"
import { createArabicPattern } from "@/utils/arabicUtils"

const route = useRoute()
const store = useStore()
const props = defineProps({
  tabs: Array,
  suraName: String,
  suraWithTashkeel: Array,
  versesBasics: Array,
  chartFreqSeries: Array,
  chartOptions: Object,
})

const emit = defineEmits(["verseSelected"])
const searchBtnText = ref(`${t("ترتيل")} ${props.suraName}`)
const inputText = ref("")
const isHeaderVisible = useHideOnScroll()

const filteredVerses = computed(() => {
  if (!inputText.value) return []

  const regex = createArabicPattern(inputText.value)

  return props.versesBasics
    .filter((verse) => regex.test(verse.verseText))
    .map((verse, index) => ({
      ...verse,
      index: index,
    }))
})

const badgeContent = computed(() => {
  return filteredVerses.value.length ? `${filteredVerses.value.length}` : "0"
})

const inputIndex = computed(() => {
  return currentIndex.value >= 0 ? currentIndex.value + 1 : 0
})

const targetTarteel = computed(() => store.getTarget?.tarteel)

const targetNumberToQuran = computed(() => {
  return store.getTarget.verseNumberToQuran
})

const onVerseSelected = (verse) => {
  emit("verseSelected", verse)
}

const activeTab = computed({
  get: () => store.getActiveSuraTab,
  set: (value) => store.setActiveSuraTab(value),
})

const suraTextRef = ref(null)
const VersesOverviewRef = ref(null)
const { scrollToActiveItem } = useWindow()

const scrollToActiveVerse = () => {
  if (activeTab.value === "suraText" && suraTextRef.value) {
    scrollToActiveItem(".active-verse-text", ".sura-text-container")
    return
  }
  if (activeTab.value === "versesTab" && VersesOverviewRef.value) {
    VersesOverviewRef.value.tablesScroll()
  }
}

defineExpose({ scrollToActiveVerse })

// Verses can render after mount, when the Quran data lands late.
watch(() => props.versesBasics, scrollToActiveVerse, { flush: "post" })
// The sura behind the verse view follows along, ready for when it closes.
watch(targetNumberToQuran, () => route.query.detail && scrollToActiveVerse(), { flush: "post" })

const updateActiveTab = (value) => {
  store.setActiveSuraTab(value)
}

const currentIndex = ref(0)
const handleClickUp = () => {
  setVerse("up")
}
const handleClickDown = () => {
  setVerse("down")
}
const setVerse = (direction) => {
  scrollToActiveVerse()
  if (!filteredVerses.value.length) {
    return
  }

  if (direction === "up") {
    if (currentIndex.value <= 0) {
      currentIndex.value = filteredVerses.value.length - 1
      return setTargetVerse(filteredVerses.value[currentIndex.value])
    }

    currentIndex.value--
    return setTargetVerse(filteredVerses.value[currentIndex.value])
  }

  if (currentIndex.value >= filteredVerses.value.length - 1) {
    currentIndex.value = -1
  }

  currentIndex.value++
  return setTargetVerse(filteredVerses.value[currentIndex.value])
}

const onEnter = (value) => {
  if (value === "") {
    setTargetVerse(props.versesBasics[0])
    return
  }
  setVerse("down")
}

const onInput = (value) => {
  inputText.value = value
  searchBtnText.value = value || `${t("ترتيل")} ${props.suraName}`
  currentIndex.value = -1
  setTimeout(() => {
    // Without a match the verse stays, and the word is still the one searched.
    if (filteredVerses.value.length) setVerse("down")
    else store.setTarget({ ...store.getTarget, tarteel: inputText.value })
  }, 100)
}

watch(targetTarteel, (value) => {
  const next = value || ""
  if (next === inputText.value) return
  inputText.value = next
  searchBtnText.value = next || `${t("ترتيل")} ${props.suraName}`
})

const handleLanding = async () => {
  if (!targetTarteel.value) {
    return
  }
  inputText.value = targetTarteel.value
  searchBtnText.value = inputText.value

  await nextTick()
  filteredVerses.value.map((verse, index) => {
    if (verse.verseNumberToQuran == targetNumberToQuran.value) {
      currentIndex.value = index
    }
  })
}

onMounted(() => {
  handleLanding()
  scrollToActiveVerse()
})

const setTargetVerse = (verse) => {
  store.setTarget({
    ...verse,
    tarteel: inputText.value,
  })
}
</script>

<style scoped>
.input-visible {
  /* App bar, page padding, sura title, search row */
  --content-height: calc(100dvh - var(--v-layout-top) - 16px - 57px - 64px);
}

.sura-text-visible {
  --content-height: calc(100dvh - var(--v-layout-top) - 16px - 57px - 48px);
}

@media (max-width: 600px) {
  .sura-text-visible,
  .input-visible {
    --content-height: calc(100dvh - var(--v-layout-top) - 16px - 40px - 104px);
  }
}

.sura-board-overflow {
  height: var(--content-height);
  overflow: auto;
}

.table-toggle-container {
  position: absolute;
  left: 03px;
  top: 4px;
  z-index: 100;
}

.sura-tabs-bar {
  position: sticky;
  bottom: 0;
  z-index: 4;
  display: flex;
  justify-content: center;
  background: rgb(var(--v-theme-background));
  padding-bottom: env(safe-area-inset-bottom);
}
</style>
