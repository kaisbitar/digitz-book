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
        @click="emit('go-back')"
      >
        {{ t("في السورة") }}
      </v-btn>
      <!-- Two lines on a narrow phone: the verse number must not be cut. -->
      <h2 class="text-h6 verse-title">
        {{ targetVerse.suraName }} - {{ t('آية') }} {{ targetVerse.verseIndex }}
      </h2>
      <v-chip v-if="inputText" color="primary" variant="tonal">
        {{ inputText }}
      </v-chip>
      <v-spacer />
      <v-btn
        :icon="isCopied ? 'mdi-check' : 'mdi-share-variant-outline'"
        size="small"
        variant="text"
        :color="isCopied ? 'success' : undefined"
        :aria-label="isCopied ? t('تم النسخ') : t('شارك الآية')"
        :title="t('شارك الآية')"
        :disabled="!canShare"
        @click="shareVerse(targetVerse)"
      />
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
          :currentWord="currentWord"
          @update:currentWord="openMeaning"
        />
      </div>
      <div class="text-caption text-medium-emphasis mt-3">
        {{ t('مصحف') }} {{ mushafNumber }} · {{ wordCount }} {{ t('كلمة') }} · {{ letterCount }} {{ t('حرف') }}
      </div>
      <GateChip v-if="gate" :gate="gate" class="mt-2" />
    </v-card>

    <h3 class="text-subtitle-1 mt-4">{{ t('عدد الحروف في كل كلمة') }}</h3>
    <!-- A long verse is wider than a phone: the chart scrolls, word by word. -->
    <div class="word-chart" dir="rtl">
      <div dir="ltr" :style="{ minWidth: `${verseWords.length * 44 + 60}px` }">
        <Chart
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
import { useVerseShare } from "@/hooks/useVerseShare"
import { useWayBack } from "@/hooks/useWayBack"
import { defineAsyncComponent } from "vue"
import { t } from "@/i18n"
import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { useCounting } from "@/mixins/counting"
import { isControl } from "@/mixins/window"
import WordSummaryMenu from "@/components/Word/WordSummaryMenu.vue"
import GateChip from "@/components/Verse/GateChip.vue"
import { gateOfVerse } from "@/utils/gates"
import getChartOptions from "@/assets/frequecyOptions"

const emit = defineEmits(["go-back"])
const store = useStore()
const dataStore = useDataStore()
const { countVerseWords, countVerseLetters } = useCounting()

const Chart = defineAsyncComponent(() => import("@/components/Chart.vue"))

const props = defineProps({
  inputText: String,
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
const verseWords = computed(() =>
  verseText.value.split(" ").filter(Boolean),
)
const letterSeries = computed(() =>
  [...verseWords.value].reverse().map((word) => countVerseLetters(word)),
)
const chartOptions = computed(() => {
  const options = getChartOptions(verseWords.value.length)
  const words = [...verseWords.value].reverse()
  options.dataLabels.formatter = (_value, opts) =>
    words[opts.dataPointIndex] || ""
  options.xaxis.categories = words
  options.xaxis.title.text = ""
  options.xaxis.labels.show = false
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

const { isCopied, canShare, shareVerse } = useVerseShare()

const onKey = (event) => {
  if (isMeaningOpen.value) return
  if (event.key === "Escape") return emit("go-back")
  if (isControl(event.target)) return
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault()
    goToOffset(event.key === "ArrowUp" ? -1 : 1)
  }
}
onMounted(() => window.addEventListener("keydown", onKey))
onUnmounted(() => window.removeEventListener("keydown", onKey))

const openMeaning = (word, element) => {
  if (currentWord.value === word && isMeaningOpen.value) {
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
.word-chart {
  overflow-x: auto;
  overflow-y: hidden;
}

.verse-details-container {
  overflow: auto;
  height: calc(95vh - 100px);
}

</style>
