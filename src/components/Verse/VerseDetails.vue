<template>
  <div class="verse-details-container">
    <div class="d-flex align-center ga-2 mb-2">
      <!-- Opened from somewhere else, a gate or a search: the sura is a step on, not
           the way back, which the header has. -->
      <v-btn
        v-if="!isFromSura"
        variant="tonal"
        size="small"
        class="flex-shrink-0"
        prepend-icon="mdi-book-open-outline"
        @click="emit('open-in-sura')"
      >
        {{ t("في السورة") }}
      </v-btn>
      <!-- Two lines on a narrow phone: the verse number must not be cut. -->
      <h2 ref="heading" class="text-h6 verse-title" tabindex="-1">
        {{ targetVerse.suraName }} - {{ t('آية') }} {{ targetVerse.verseIndex }}
      </h2>
      <v-chip v-if="hasWord && !$vuetify.display.xs" color="primary" variant="tonal" size="small">
        {{ t("البحث: {word}", { word: fullWord(inputText) }) }}
      </v-chip>
      <v-spacer />
      <v-btn
        :icon="isCopied ? 'mdi-check' : 'mdi-content-copy'"
        size="small"
        variant="text"
        :color="isCopied ? 'success' : undefined"
        :aria-label="isCopied ? t('تم النسخ') : t('انسخ الآية')"
        :title="t('انسخ الآية')"
        :disabled="!canShare"
        @click="copyVerse(targetVerse)"
      />
      <ShareMenu :passage="passage(Number(targetVerse.verseNumberToQuran))" :label="t('شارك الآية')" />
      <v-btn
        icon="mdi-chevron-up"
        size="small"
        variant="text"
        :aria-label="t('الآية السابقة')"
        :disabled="!verseAt(-1)"
        @click="goToOffset(-1)"
      />
      <v-btn
        icon="mdi-chevron-down"
        size="small"
        variant="text"
        :aria-label="t('الآية التالية')"
        :disabled="!verseAt(1)"
        @click="goToOffset(1)"
      />
    </div>
    <v-divider class="mb-3" />

    <v-card variant="outlined" class="pa-4 selected-verse">
      <!-- Always right to left, also when the interface is in English. -->
      <div dir="rtl">
        <VerseDetailsWords
          :verse="verseText"
          :inputText="inputText"
          :verses="verses"
          :currentWord="currentWord"
          @update:currentWord="openMeaning"
        />
      </div>
      <div class="text-caption text-medium-emphasis mt-3">
        {{ t('الآية {n} من القرآن', { n: mushafNumber }) }} · {{ counted(wordCount, 'word') }} · {{ counted(letterCount, 'letter') }}
      </div>
      <GateChip v-if="gate" :gate="gate" class="mt-2" />
    </v-card>

    <h3 class="text-subtitle-1 mt-4">{{ t('عدد الحروف في كل كلمة') }}</h3>
    <!-- A long verse is wider than a phone: the chart scrolls, word by word. -->
    <div class="word-chart" dir="rtl">
      <div dir="ltr" :style="{ minWidth: `${verseWords.length * roomForWord + 60}px` }">
        <!-- Drawn anew for each verse: it keeps the width it was made with. -->
        <Chart
          :key="mushafNumber"
          :series="[{ data: letterSeries }]"
          :options="chartOptions"
          height="280"
        />
      </div>
    </div>

    <WordSummaryMenu
      v-model="isMeaningOpen"
      :word="currentWord"
      :target="wordElement"
    />
  </div>
</template>

<script setup>
import ShareMenu from "@/components/Verse/ShareMenu.vue"
import { useVerseShare } from "@/hooks/useVerseShare"
import { useWayBack } from "@/hooks/useWayBack"
import { topWindow } from "@/utils/topWindow"
import { defineAsyncComponent } from "vue"
import { t } from "@/i18n"
import { counted } from "@/utils/counted"
import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { useCounting } from "@/mixins/counting"
import { isControl } from "@/mixins/window"
import WordSummaryMenu from "@/components/Word/WordSummaryMenu.vue"
import GateChip from "@/components/Verse/GateChip.vue"
import { matcherOf } from "@/utils/arabicUtils"
import { gateOfVerse } from "@/utils/gates"
import { fullWord } from "@/utils/writtenForm"
import getChartOptions from "@/assets/frequecyOptions"

const emit = defineEmits(["go-back", "open-in-sura"])
const store = useStore()
const dataStore = useDataStore()
const { countVerseWords, countVerseLetters } = useCounting()

const Chart = defineAsyncComponent(() => import("@/components/Chart.vue"))

const props = defineProps({
  inputText: String,
  // The verses of the sura.
  verses: { type: Array, default: () => [] },
})

const { isFromSura } = useWayBack()
const currentWord = ref("")
const wordElement = ref(null)
const isMeaningOpen = ref(false)
const targetVerse = computed(() => store.target)
const oneQuranFile = computed(() => dataStore.getOneQuranFile)
const gate = computed(() => gateOfVerse(targetVerse.value))
const verseText = computed(() => targetVerse.value?.verseText || "")
const mushafNumber = computed(() => targetVerse.value?.verseNumberToQuran)
const wordCount = computed(() => countVerseWords(verseText.value))
const letterCount = computed(() => countVerseLetters(verseText.value))
const hasWord = computed(() => !!props.inputText && matcherOf(props.inputText, props.verses).test(verseText.value))
const verseWords = computed(() =>
  verseText.value.split(" ").filter(Boolean),
)
const letterSeries = computed(() =>
  [...verseWords.value].reverse().map((word) => countVerseLetters(word)),
)
// Two long words side by side need more room, or the chart leaves out the second.
const roomForWord = computed(() => {
  const long = verseWords.value.map((word) => word.replace(/[\u064B-\u0652\u0670]/g, "").length + 2)
  return Math.max(48, ...long.map((length, at) => ((length + (long[at + 1] || 0)) / 2) * 9))
})
const chartOptions = computed(() => {
  const options = getChartOptions(verseWords.value.length)
  const words = [...verseWords.value].reverse()
  options.dataLabels.formatter = (_value, opts) =>
    `${words[opts.dataPointIndex] || ""} ${letterSeries.value[opts.dataPointIndex] ?? ""}`
  options.xaxis.categories = words
  options.xaxis.title.text = ""
  options.xaxis.labels.show = false
  options.xaxis.tooltip = { enabled: false }
  options.tooltip = {
    ...options.tooltip,
    custom: ({ dataPointIndex: at }) =>
      `<div class="word-tip" dir="rtl">${words[at]} · ${counted(letterSeries.value[at], "letter")}</div>`,
  }
  return options
})

const verseAt = (offset) => {
  const number = parseInt(mushafNumber.value) + offset
  return oneQuranFile.value?.find((item) => item.verseNumberToQuran === number)
}
const goToOffset = (offset) => {
  const verse = verseAt(offset)
  if (verse) store.setTarget({ ...verse, tarteel: props.inputText })
}

const { isCopied, canShare, copyVerse, passage } = useVerseShare()

const onKey = (event) => {
  if (isMeaningOpen.value) return
  // A menu over the verse takes the key for itself.
  if (event.key === "Escape") return topWindow() ? undefined : emit("go-back")
  // A button that was clicked keeps the keyboard, and has no use for the arrows.
  if (isControl(event.target) && !event.target.closest(".verse-details-container [role=button], .verse-details-container button")) return
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault()
    goToOffset(event.key === "ArrowUp" ? -1 : 1)
  }
}
// The keyboard and a screen reader go on in the verse, not behind it.
const heading = ref(null)
onMounted(() => {
  window.addEventListener("keydown", onKey)
  heading.value?.focus({ preventScroll: true })
})
onUnmounted(() => window.removeEventListener("keydown", onKey))

const openMeaning = (word, element) => {
  if (wordElement.value === element && isMeaningOpen.value) {
    isMeaningOpen.value = false
    return
  }
  currentWord.value = word
  wordElement.value = element
  // After this click: the menu treats a click on its target as outside.
  setTimeout(() => (isMeaningOpen.value = true))
}

watch(verseText, () => {
  currentWord.value = ""
  isMeaningOpen.value = false
})
</script>

<style lang="scss">
/* Only a landing place for the keyboard, not a control. */
.verse-title {
  outline: none;
}

.word-tip {
  padding: 4px 10px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.16);
  border-radius: 4px;
  background: rgb(var(--v-theme-background));
}

.word-chart {
  overflow-x: auto;
  overflow-y: hidden;
}

.verse-details-container {
  overflow: auto;
  height: calc(95vh - 100px);
}

</style>
