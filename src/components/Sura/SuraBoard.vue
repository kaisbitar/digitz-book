<template>
  <SuraHeader
    ref="headerRef"
    class="mb-2 mt-n3"
    :hideSearch="activeTab === 'suraText' && !inputText"
    :search="inputText"
    :placeholderText="suraTitle(suraName)"
    :badgeContent="badgeContent"
    :inputIndex="inputIndex"
    :isPart="isPart"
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
        v-else-if="activeTab === 'suraText' && ($vuetify.display.width <= 600 || $vuetify.display.height <= 480)"
        class="ms-auto"
        icon="mdi-fullscreen"
        variant="text"
        size="small"
        :aria-label="t('ملء الشاشة')"
        @click="suraTextRef?.startReading()"
      />
      <!-- On a phone the button beside the text stays behind at the top of the sura. -->
      <v-btn
        v-if="activeTab === 'suraText' && !store.isWholeQuran && ($vuetify.display.width <= 600 || $vuetify.display.height <= 480)"
        icon="mdi-layers-outline"
        variant="text"
        size="small"
        :aria-label="t('السياق العام')"
        :title="t('السياق العام')"
        @click="suraTextRef?.openContexts()"
      />
      <ShareMenu
        v-if="activeTab === 'suraText'"
        :passage="suraToShare"
        :label="t('انسخ وشارك')"
      >
        <v-list-item prepend-icon="mdi-format-list-checks" :title="t('حدّد آيات')" :subtitle="t('للنسخ أو المشاركة')" @click="suraTextRef?.startPicking()" />
      </ShareMenu>
    </template>
  </SuraHeader>

  <v-window
    v-model="activeTab"
    class="sura-window"
    :style="{ '--sura-around': `${around}px` }"
    :touch="false"
  >
    <v-window-item value="suraText" @before-enter="onTextShown">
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
        @verseSelected="onVerseSelected"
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
import ShareMenu from "@/components/Verse/ShareMenu.vue"
import { linkTo } from "@/hooks/useVerseShare"
import { t } from "@/i18n"
import { restoreAgain, useWindow } from "@/mixins/window"
import { useStore } from "@/stores/appStore"
import { useRoute } from "vue-router"
import { useHideOnScroll } from "@/hooks/useHideOnScroll"
import { matcherOf } from "@/utils/arabicUtils"
import { suraTitle } from "@/utils/suraUtils"

// Loaded when their tab is opened: the chart library is large.
const SuraLetters = defineAsyncComponent(() => import("@/components/Sura/SuraLetters.vue"))
const SuraFrequency = defineAsyncComponent(() => import("@/components/Sura/SuraFrequency.vue"))
const SuraHums = defineAsyncComponent(() => import("@/components/Sura/SuraHums.vue"))

const route = useRoute()
const store = useStore()
// Of a whole sura only its link goes along; verses are chosen first.
const suraToShare = computed(() => ({
  title: suraTitle(props.suraName),
  url: linkTo(`sura/${store.isWholeQuran ? 0 : Number(store.getTarget.suraNumber) || 1}`),
}))
const props = defineProps({
  tabs: Array,
  suraName: String,
  versesBasics: Array,
  chartFreqSeries: Array,
  chartOptions: Object,
})

const emit = defineEmits(["verseSelected"])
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

  const matcher = matcherOf(inputText.value, props.versesBasics)

  return props.versesBasics
    .filter((verse) => matcher.test(verse.verseText))
    .map((verse, index) => ({
      ...verse,
      index: index,
    }))
})

const isPart = computed(() => matcherOf(inputText.value, props.versesBasics).isPart)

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

// From another tab: where the reader was in the text, not at the chosen verse again.
const onTextShown = () => {
  if (!suraTextRef.value?.restorePlace()) scrollToActiveVerse()
}

defineExpose({ scrollToActiveVerse })

// Verses can render after mount, when the Quran data lands late.
watch(() => props.versesBasics, scrollToActiveVerse, { flush: "post" })
// The sura behind the verse view follows along, ready for when it closes.
watch(targetNumberToQuran, () => route.query.detail && scrollToActiveVerse(), { flush: "post" })

const updateActiveTab = (value) => {
  store.setActiveSuraTab(value)
}

// Where the reader is, among the verses with the word: -1 on a verse without it.
const placeOfVerse = ({ verseIndex, verseNumberToQuran }) => Number(store.isWholeQuran ? verseNumberToQuran : verseIndex)
const place = computed(() => Number(store.getTarget.verseIndex) || 1)
const currentIndex = computed(() => filteredVerses.value.findIndex((verse) => placeOfVerse(verse) === place.value))

const handleClickUp = () => setVerse("up")
const handleClickDown = () => setVerse("down")
// The next match after the verse the reader is at, and round again at the end.
const setVerse = (direction) => {
  typingFrom = null
  const matches = filteredVerses.value
  if (!matches.length) return
  const next =
    direction === "up"
      ? matches.findLast((verse) => placeOfVerse(verse) < place.value) || matches.at(-1)
      : matches.find((verse) => placeOfVerse(verse) > place.value) || matches[0]
  setTargetVerse(next)
  scrollToActiveVerse()
}

const onEnter = () => {
  if (!inputText.value) return
  if (!typingTimer) return setVerse("down")
  clearTimeout(typingTimer)
  chooseFirst()
}

// While a word is typed, only a pause moves the text: to the first match from where the
// typing began. Without a match the verse stays.
const PAUSE = 450
let typingFrom = null
let typingTimer = null
// Where the typing itself has led: from any other verse it begins anew.
let typingLedTo = null
const here = () => `${store.getTarget.fileName} ${place.value}`
const chooseFirst = () => {
  typingTimer = null
  const from = typingFrom ?? place.value
  const next = filteredVerses.value.find((verse) => placeOfVerse(verse) >= from) || filteredVerses.value[0]
  if (!next) return store.setTarget({ ...store.getTarget, tarteel: inputText.value })
  setTargetVerse(next)
  typingLedTo = here()
  scrollToActiveVerse()
}
const onInput = (value) => {
  inputText.value = value
  if (typingFrom === null || here() !== typingLedTo) {
    typingFrom = place.value
    typingLedTo = here()
  }
  clearTimeout(typingTimer)
  typingTimer = setTimeout(chooseFirst, PAUSE)
}
onUnmounted(() => clearTimeout(typingTimer))

watch(targetTarteel, (value) => {
  const next = value || ""
  if (next === inputText.value) return
  clearTimeout(typingTimer)
  typingFrom = null
  inputText.value = next
})

// The Arabic font can arrive after the first scroll and moves every line, by many
// verses in a long sura. Scroll again then, unless the reader has begun to.
const HANDS = ["wheel", "touchstart", "pointerdown", "keydown"]
let isReaderMoving = false
const onHands = () => (isReaderMoving = true)
let textObserver = null
let settleTimer = null
const onTextHeight = () => {
  clearTimeout(settleTimer)
  if (!isReaderMoving) settleTimer = setTimeout(() => restoreAgain(".sura-text-container", store.getTarget.fileName) || scrollToActiveVerse(), 100)
}

onMounted(() => {
  inputText.value = targetTarteel.value || ""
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
