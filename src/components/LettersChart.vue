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

const selectDataPoint = (letterIndex) => {
  if (chartRef.value && chartRef.value.chart) {
    chartRef.value.chart.toggleDataPointSelection(0, letterIndex)
  }
}

const showTooltipForLetter = () => {
  if (!chartRef.value) return
  const letterIndex = letters.value.categories.findIndex(
    (cat) => cat === props.letter
  )
  if (letterIndex === -1) {
    selectedLetter.value = null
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
