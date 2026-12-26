<template>
  <SuraHeader
    ref="headerRef"
    class="mb-2 mt-n3"
    :hideSearch="activeTab === 'suraText' && !inputText"
    :search="inputText"
    :placeholderText="suraTitle(suraName)"
    :badgeContent="badgeContent"
    :inputIndex="inputIndex"
    @update:search="onInput"
    @enter="onEnter"
    @navigate-up="handleClickUp"
    @navigate-down="handleClickDown"
  >
    <template #actions>
      <template v-if="activeTab === 'versesTab'">
        <AppTableToggle />
        <AppNumbersToggle />
      </template>
      <v-btn
        v-else-if="activeTab === 'suraText' && $vuetify.display.width <= 600"
        class="ms-auto"
        icon="mdi-fullscreen"
        variant="text"
        size="small"
        :aria-label="t('ملء الشاشة')"
        @click="suraTextRef?.startReading()"
      />
    </template>
  </SuraHeader>

  <v-window
    v-model="activeTab"
    class="sura-window"
    :style="{ '--sura-around': `${around}px` }"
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
  <div ref="tabsRef" class="sura-tabs-bar">
    <AppTabs
      :tabs="tabs"
      :activeTab="activeTab"
      @update:activeTab="updateActiveTab"
    />
  </div>
</template>

<script setup>
import { defineAsyncComponent } from "vue"
import AppNumbersToggle from "@/components/App/AppNumbersToggle.vue"
import { t } from "@/i18n"
import { useWindow } from "@/mixins/window"
import { useStore } from "@/stores/appStore"
import { useRoute } from "vue-router"
import { useHideOnScroll } from "@/hooks/useHideOnScroll"
import { createArabicPattern } from "@/utils/arabicUtils"
import { suraTitle } from "@/utils/suraUtils"

// Loaded when their tab is opened: the chart library is large.
const SuraLetters = defineAsyncComponent(() => import("@/components/Sura/SuraLetters.vue"))
const SuraFrequency = defineAsyncComponent(() => import("@/components/Sura/SuraFrequency.vue"))
const SuraHums = defineAsyncComponent(() => import("@/components/Sura/SuraHums.vue"))

const route = useRoute()
const store = useStore()
const props = defineProps({
  tabs: Array,
  suraName: String,
  versesBasics: Array,
  chartFreqSeries: Array,
  chartOptions: Object,
})

const emit = defineEmits(["verseSelected"])
const searchBtnText = ref(`${t("ترتيل")} ${props.suraName}`)
const inputText = ref("")

// What stands above and below the text. Measured, because the title and the
// search take one line or two, depending on the screen and the language.
const headerRef = ref(null)
const tabsRef = ref(null)
const around = ref(130)
let observer = null
const measure = () => {
  const header = headerRef.value?.$el?.offsetHeight || 0
  const tabs = tabsRef.value?.offsetHeight || 0
  // The page padding above, less what the title is pulled up, and the gap below it.
  if (header && tabs) around.value = header + tabs + 16 - 12 + 8
}
onMounted(() => {
  measure()
  observer = new ResizeObserver(() => requestAnimationFrame(measure))
  for (const element of [headerRef.value?.$el, tabsRef.value]) if (element) observer.observe(element)
})
onUnmounted(() => observer?.disconnect())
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

// The Arabic font can arrive after the first scroll and moves every line, by many
// verses in a long sura. Scroll again then, unless the reader has begun to.
const HANDS = ["wheel", "touchstart", "pointerdown", "keydown"]
let isReaderMoving = false
const onHands = () => (isReaderMoving = true)
let textObserver = null
let settleTimer = null
const onTextHeight = () => {
  clearTimeout(settleTimer)
  if (!isReaderMoving) settleTimer = setTimeout(scrollToActiveVerse, 100)
}

onMounted(() => {
  handleLanding()
  scrollToActiveVerse()
  HANDS.forEach((name) => window.addEventListener(name, onHands, { passive: true }))
  // The height tells it in every browser; Safari does not report late fonts.
  const text = document.querySelector(".sura-text-container .verse-container")
  textObserver = new ResizeObserver(onTextHeight)
  if (text) textObserver.observe(text)
})
onUnmounted(() => {
  HANDS.forEach((name) => window.removeEventListener(name, onHands))
  textObserver?.disconnect()
  clearTimeout(settleTimer)
})

const setTargetVerse = (verse) => {
  const { fileName } = store.getTarget
  store.setTarget({
    ...verse,
    // Searching the whole Quran stays in it, instead of leaving for one sura.
    ...(store.isWholeQuran && { fileName, verseIndex: Number(verse.verseNumberToQuran) }),
    tarteel: inputText.value,
  })
}
</script>

<style scoped>
.sura-window {
  --content-height: calc(100dvh - var(--v-layout-top) - var(--sura-around));
}

.sura-board-overflow {
  height: var(--content-height);
  overflow: auto;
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
