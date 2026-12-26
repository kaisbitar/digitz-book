<template>
  <v-card variant="plain" :class="{ 'h-100': fill }">
    <!-- {{ spiritualLetters }} -->
    <v-card-text v-if="selectedLetter" class="text-center letters-container">
      {{ selectedLetter.index + 1 }}
      <span class="text-h2 font-weight-bold ml-4">{{
        selectedLetter.letter
      }}</span>
      <span class="text-h4 ml-4"
        >{{ selectedLetter.count }}<span class="text-caption">{{ t('مرة') }}</span></span
      >
      <!-- ة is counted with ه, and every hamza with its letter: say so. -->
      <div v-if="letter !== selectedLetter.letter" class="text-caption">{{ t("تُعدّ «{typed}» هنا مع «{letter}».", { typed: letter, letter: selectedLetter.letter }) }}</div>
    </v-card-text>
    <!-- Not before the text is here: the chart cannot be drawn from nothing. -->
    <VueApexCharts
      v-if="letters.categories.length"
      ref="chartRef"
      :series="letters.series"
      :options="chartOptions"
      :height="fill ? '100%' : 'auto'"
      :class="$vuetify.display.xs ? '' : 'px-9'"
    />
  </v-card>
</template>

<script setup>
import { t } from "@/i18n"
import VueApexCharts from "vue3-apexcharts"

import { useDataStore } from "@/stores/dataStore"
import { getBaseChar } from "@/utils/letterUtils"
import { computed, ref, onMounted, watch, nextTick } from "vue"
import lettersOptions, { lettersPercentLabel } from "@/assets/lettersOptions"

const props = defineProps({
  letter: { type: String, default: "" },
  // Stretch the chart to the height of its parent
  fill: { type: Boolean, default: false },
})
const spiritualLetters = [
  "الم",
  "الر",
  "المر",
  "كهيعص",
  "ص",
  "ن",
  "المص",
  "ق",
  "يس",
  "طسم",
  "طه",
  "حم",
  " حم، عسق",
  "طس",
]
const chartOptions = computed(() => {
  const baseOptions = lettersOptions()
  if (selectedLetter.value) {
    return {
      ...baseOptions,
      dataLabels: {
        ...baseOptions.dataLabels,
        enabled: true,
        formatter: function (val, opts) {
          const currentLetter = letters.value.categories[opts.dataPointIndex]
          if (currentLetter !== selectedLetter.value.letter) return ""
          return lettersPercentLabel(val, opts)
        },
      },
    }
  }
  return baseOptions
})
const dataStore = useDataStore()
const chartRef = ref(null)
const selectedLetter = ref(null)

const letters = computed(() => {
  const data = dataStore.getQuranLetterCounts
  if (!data) return { categories: [], series: [] }

  const sortedEntries = Object.entries(data).sort((a, b) => b[1] - a[1])
  return {
    categories: sortedEntries.map(([letter]) => letter),
    series: [
      {
        name: "Letter Count",
        data: sortedEntries.map(([letter, count]) => ({
          x: letter,
          y: count,
          letterCount: `${letter}: ${count}`,
        })),
      },
    ],
  }
})

// The chart only toggles: the bar marked before has to be let go.
let marked = -1
const selectDataPoint = (letterIndex) => {
  const chart = chartRef.value?.chart
  if (!chart || marked === letterIndex) return
  if (marked >= 0) chart.toggleDataPointSelection(0, marked)
  if (letterIndex >= 0) chart.toggleDataPointSelection(0, letterIndex)
  marked = letterIndex
}

const showTooltipForLetter = () => {
  if (!chartRef.value) return
  const letterIndex = letters.value.categories.findIndex(
    (cat) => cat === getBaseChar(props.letter)
  )
  if (letterIndex === -1) {
    selectedLetter.value = null
    selectDataPoint(-1)
    return
  }

  selectedLetter.value = {
    letter: letters.value.categories[letterIndex],
    count: letters.value.series[0].data[letterIndex].y,
    index: letterIndex,
  }
  selectDataPoint(letterIndex)
}

watch(
  () => props.letter,
  (newLetter) => {
    if (!newLetter) {
      selectedLetter.value = null
      selectDataPoint(-1)
      return
    }
    nextTick(() => {
      showTooltipForLetter()
    })
  }
)

onMounted(async () => {
  await nextTick()
  if (props.letter) {
    showTooltipForLetter()
  }
})
</script>

<style scoped>
.letters-container {
  position: absolute;
  z-index: 4;
  left: 35%;
  top: 45%;
  transform: translate(-50%, -50%);
  width: auto;
}
</style>
