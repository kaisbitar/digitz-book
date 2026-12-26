<template>
  <v-card elevation="0" class="sura-board-overflow bg-background">
    <!-- Above the bars, so that it hides none of them. -->
    <div v-if="wordReport.length" class="d-flex flex-wrap ga-1 px-3 pt-2" dir="rtl">
      <v-chip v-for="item in wordReport" :key="item.letter" size="small" variant="tonal">
        <span class="font-weight-bold me-2" lang="ar">{{ item.letter }}</span>{{ item.count }}
      </v-chip>
    </div>
    <p class="text-caption text-medium-emphasis px-3 pt-2 mb-0" aria-live="polite">
      <template v-if="tapped"><strong lang="ar">{{ tapped.letter }}</strong> {{ counted(tapped.count, "time") }} · </template>
      {{ t("الحروف مرتّبة بحسب كثرتها في القرآن كله.") }}
    </p>
    <div v-if="letterOrder.length" @touchend.passive="onTouch">
      <VueApexCharts :series="series" :options="chartOptions" :height="height" />
    </div>
  </v-card>
</template>

<script setup>
import { t } from "@/i18n"
import VueApexCharts from "vue3-apexcharts"
import { computed, ref, watch } from "vue"
import { counted } from "@/utils/counted"
import { useTheme } from "vuetify"
import lettersOptions from "@/assets/lettersOptions"
import { countLettersInQuran, lettersOf } from "@/utils/letterUtils"
import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"

const props = defineProps({
  verses: Array,
  word: String,
})

const store = useStore()
const dataStore = useDataStore()
const theme = useTheme()

// Letter order follows the main Quran letters chart (Quran-wide frequency),
// so each letter keeps the same position in every sura.
const letterOrder = computed(() =>
  Object.entries(dataStore.getQuranLetterCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([letter]) => letter),
)

// Vowels are stripped so حروف counts match the sura index.
const suraCounts = computed(() => {
  const text = (props.verses || [])
    .map((verse) => verse.verseText)
    .join(" ")
    .replace(
      /[\u064B-\u0652\u0670\u0656-\u065F\u0610-\u061A\u06D6-\u06ED\s]/g,
      "",
    )

  return countLettersInQuran(text)
})

const counts = computed(() =>
  letterOrder.value.map((letter) => suraCounts.value[letter] || 0),
)

// By touch the chart says nothing itself: the bar under the finger is named above it.
const tapped = ref(null)
watch(() => props.verses, () => (tapped.value = null))
const onTouch = ({ currentTarget, changedTouches }) => {
  const plot = currentTarget.querySelector(".apexcharts-grid")?.getBoundingClientRect()
  const at = plot && Math.floor(((changedTouches[0].clientX - plot.left) / plot.width) * letterOrder.value.length)
  const letter = letterOrder.value[at]
  if (letter) tapped.value = { letter, count: counts.value[at] || 0 }
}

const wordLetters = computed(() => lettersOf(props.word))

const wordReport = computed(() => {
  const report = []
  for (const letter of wordLetters.value) {
    const index = letterOrder.value.indexOf(letter)
    if (index < 0) continue
    report.push({ letter, count: counts.value[index] || 0 })
  }
  return report
})

const series = computed(() => [{ name: t("عدد الحروف"), data: counts.value }])

const chartOptions = computed(() => {
  const options = lettersOptions()
  options.series = series.value
  options.xaxis = {
    ...options.xaxis,
    categories: letterOrder.value,
    min: 0,
    title: { ...options.xaxis.title, text: store.isWholeQuran ? t("حروف الكتاب") : t("حروف السورة") },
  }
  options.dataLabels = { ...options.dataLabels }
  options.yaxis = {
    ...options.yaxis,
    max: Math.ceil(Math.max(...counts.value, 0) * 1.1),
  }
  options.tooltip = {
    ...options.tooltip,
    custom: ({ dataPointIndex, w }) =>
      `<div class="text-h4 pa-1">${w.globals.labels[dataPointIndex]} <span class="text-caption">${w.globals.series[0][dataPointIndex]} ${t("مرة")}</span></div>`,
  }
  if (!wordLetters.value.length) return options

  const colors = theme.current.value?.colors || theme.themes.value.light.colors
  options.theme = { monochrome: { enabled: false } }
  options.legend = { show: false }
  options.fill = { type: "solid", opacity: 0.9 }
  options.plotOptions = {
    ...options.plotOptions,
    bar: { ...options.plotOptions.bar, distributed: true },
  }
  options.colors = letterOrder.value.map((letter) =>
    wordLetters.value.includes(letter) ? colors.match : "#cccccc",
  )
  return options
})

const height = computed(() => Math.max(300, window.innerHeight - 320))
</script>

