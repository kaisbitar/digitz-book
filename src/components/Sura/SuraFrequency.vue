<template>
  <v-card ref="card" class="px-4 sura-board-overflow bg-background" elevation="0">
    <v-card-text v-if="verse" ref="text" class="px-0 pb-1">
      <!-- The chosen verse, and the way to it. -->
      <div
        class="freq-verse selected-verse"
        role="button"
        tabindex="0"
        :title="t('فتح الآية')"
        @click="openVerse()"
        @keydown.enter.stop="openVerse()"
        dir="rtl"
        lang="ar"
        v-html="matcher.mark(verse.verseText || '')"
      ></div>
      <div class="text-caption text-medium-emphasis mt-1">
        {{ t('آية') }} {{ verse.verseIndex }} · {{ t('الآية {n} من القرآن', { n: verse.verseNumberToQuran }) }} ·
        {{ counted(wordCount, 'word') }} · {{ counted(letterCount, 'letter') }}
      </div>
    </v-card-text>

    <div v-if="pointCount && height" @click="chooseAt" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
      <!-- Made anew for another height: resized while it is drawing, it stays empty. -->
      <Chart :key="height" :series="rtlFreqSeries" :options="chartOptions" :height="height" />
    </div>
  </v-card>
</template>

<script setup>
import { t } from "@/i18n"
import { counted } from "@/utils/counted"
import { useTheme } from "vuetify"
import { useStore } from "@/stores/appStore"
import getChartOptions from "@/assets/frequecyOptions"
import { useCounting } from "@/mixins/counting"
import { matcherOf } from "@/utils/arabicUtils"
import { rtlIndex, rtlSeries } from "@/utils/chartRtl"
import { suraTitle } from "@/utils/suraUtils"

const LONG_SURA = 100
const LABEL_STEP = 10
const MARKER_SIZE = 12
const MATCH_SIZE = 6
const HOVER_SIZE = 6
const SELECT_COLOR = "#9E9E9E"

const chartRoot = (chart) => chart?.w?.globals?.dom?.baseEl

const raiseMarker = (chart) => {
  const root = chartRoot(chart)
  if (!root) return
  const labels = root.querySelector(".apexcharts-datalabels")
  const marker = root.querySelector(".apexcharts-series-markers-wrap")
  if (!labels || !marker || marker.previousElementSibling === labels) return
  labels.after(marker)
}

const placeTip = (event, root) => {
  const tip = root.querySelector(".apexcharts-tooltip")
  if (!tip) return
  const box = root.getBoundingClientRect()
  let x = event.clientX - box.left + 14
  let y = event.clientY - box.top + 14
  if (x + tip.offsetWidth > box.width) x = event.clientX - box.left - tip.offsetWidth - 14
  if (y + tip.offsetHeight > box.height) y = event.clientY - box.top - tip.offsetHeight - 14
  if (x < 0) x = 8
  if (y < 0) y = 8
  tip.style.left = `${x}px`
  tip.style.top = `${y}px`
}

const placeLine = (event, root) => {
  const line = root.querySelector(".apexcharts-xcrosshairs")
  const grid = root.querySelector(".apexcharts-grid")
  if (!line || !grid) return
  const box = grid.getBoundingClientRect()
  const width = Number(line.getAttribute("width")) || 0
  let x = event.clientX - box.left - width / 2
  if (x < 0) x = 0
  if (x > box.width) x = box.width
  line.setAttribute("x", x)
  line.setAttribute("x1", x)
  line.setAttribute("x2", x)
  line.classList.add("apexcharts-active")
}

const chartPoints = (chart, root) => {
  const markers = [...(root?.querySelectorAll(".apexcharts-series-markers-wrap .apexcharts-marker") || [])]
  if (markers.length) {
    return markers.map((marker, at) => ({
      at: Number(marker.getAttribute("rel") ?? at),
      x: Number(marker.getAttribute("cx")),
      y: Number(marker.getAttribute("cy")),
    }))
  }
  return (chart?.w?.globals?.pointsArray?.[0] || []).map((point, at) => ({
    at,
    x: point[0],
    y: point[1],
  }))
}

const nearestPoint = (event, chart) => {
  const root = chartRoot(chart)
  const grid = root?.querySelector(".apexcharts-grid")
  const points = chartPoints(chart, root).filter(
    (point) => Number.isFinite(point.x) && Number.isFinite(point.y),
  )
  if (!grid || !points.length) return null
  const x = event.clientX - grid.getBoundingClientRect().left
  return points.reduce((best, point) =>
    Math.abs(point.x - x) < Math.abs(best.x - x) ? point : best,
  )
}

const placeHoverMarker = (event, chart) => {
  const root = chartRoot(chart)
  const host = root?.querySelector(".apexcharts-plot-series")
  if (!host) return
  const point = nearestPoint(event, chart)
  if (!point) {
    host.querySelector(".freq-hover-marker")?.remove()
    return
  }
  const { x, y } = point
  let marker = host.querySelector(".freq-hover-marker")
  if (!marker) {
    marker = document.createElementNS("http://www.w3.org/2000/svg", "circle")
    marker.setAttribute("class", "freq-hover-marker")
    marker.setAttribute("r", String(HOVER_SIZE))
    marker.setAttribute("stroke-width", "2")
    marker.setAttribute("pointer-events", "none")
  }
  const colors = theme.current.value?.colors || theme.themes.value.light.colors
  marker.setAttribute("fill", colors.primary)
  marker.setAttribute("stroke", colors.surface)
  marker.setAttribute("cx", x)
  marker.setAttribute("cy", y)
  host.appendChild(marker)
}

const { countVerseWords, countVerseLetters } = useCounting()
const props = defineProps({
  chartFreqSeries: Array,
  verses: Array,
})

const emit = defineEmits(["verseSelected"])
// From the list: a verse of the whole Quran knows its sura there.
const openVerse = () => {
  const item = props.verses[Number(target.value.verseIndex) - 1]
  if (item) emit("verseSelected", item)
}

const store = useStore()
const theme = useTheme()

const target = computed(() => store.getTarget)
const verse = computed(() => target.value)
const wordCount = computed(() => countVerseWords(verse.value?.verseText || ""))
const letterCount = computed(() =>
  countVerseLetters(verse.value?.verseText || ""),
)
const rtlFreqSeries = computed(() => rtlSeries(props.chartFreqSeries))

// One point stands for a verse, or in the whole Quran for a sura.
const suraOf = (verse) => parseInt(verse?.fileName) - 1
const pointCount = computed(() =>
  store.isWholeQuran ? props.chartFreqSeries?.[0]?.data?.length || 0 : props.verses.length,
)
const firstVerses = computed(() => {
  const first = []
  if (store.isWholeQuran) for (const item of props.verses) first[suraOf(item)] ??= item
  return first
})

const selectedPoint = computed(() => {
  const length = props.verses.length
  if (store.isWholeQuran) return suraOf(props.verses[target.value.verseIndex - 1] || props.verses[0])
  const verseIndex = Number(target.value?.verseIndex)
  if (!length || !verseIndex) return -1
  return verseIndex - 1
})
const matcher = computed(() => matcherOf(target.value?.tarteel, props.verses))
const matchPoints = computed(() => {
  const points = []
  props.verses?.forEach((item, index) => {
    if (matcher.value.test(item.verseText)) points.push(store.isWholeQuran ? suraOf(item) : index)
  })
  return [...new Set(points)]
})
const chartOptions = computed(() => {
  const length = pointCount.value
  const options = getChartOptions(length)
  const point = selectedPoint.value
  const matches = matchPoints.value
  const labelColor = theme.themes.value.light.colors.surface

  options.chart.events = {
    mounted: (chart) => {
      shownChart = chart
      raiseMarker(chart)
    },
    updated: raiseMarker,
    animationEnd: raiseMarker,
    mouseMove: (event, chart) => {
      const root = chartRoot(chart)
      if (!root || !event) return
      requestAnimationFrame(() => {
        placeTip(event, root)
        placeLine(event, root)
        placeHoverMarker(event, chart)
      })
    },
    mouseLeave: (_event, chart) => {
      chartRoot(chart)?.querySelector(".freq-hover-marker")?.remove()
    },
  }

  options.tooltip = {
    ...options.tooltip,
    // By touch the chosen verse stands above already, and the box would cover the curve.
    enabled: window.matchMedia("(hover: hover)").matches,
    intersect: false,
    followCursor: true,
    custom: ({ dataPointIndex }) => {
      const verses = props.verses
      const verseIndex = rtlIndex(dataPointIndex, length)
      if (verseIndex < 0) return ""
      if (store.isWholeQuran) {
        const sura = firstVerses.value[verseIndex]
        if (!sura) return ""
        return `<div class="freq-tip">
          <div>${verseIndex + 1}. ${suraTitle(sura.suraName)}</div>
          <div class="freq-tip-stats">${props.chartFreqSeries[0].data[verseIndex]} ${t("كلمة")}</div>
        </div>`
      }
      const next = verses[verseIndex]
      if (!next?.verseText) return ""
      const text = matcher.value.mark(next.verseText)
      const words = countVerseWords(next.verseText)
      const letters = countVerseLetters(next.verseText)
      const selected = verseIndex === point ? " selected-verse" : ""
      return `<div class="freq-tip${selected}">
        <div dir="rtl">${text}</div>
        <div class="freq-tip-stats">${t("آية")} ${next.verseIndex} · ${t("مصحف")} ${next.verseNumberToQuran} · ${words} ${t("كلمة")} · ${letters} ${t("حرف")}</div>
      </div>`
    },
  }

  options.xaxis.title = { ...options.xaxis.title, text: store.isWholeQuran ? t("عدد كلمات كل سورة") : t("عدد كلمات كل آية") }
  options.chart.offsetY = 0
  options.grid.padding = {
    ...options.grid.padding,
    bottom: 16,
  }
  options.xaxis.axisBorder = { show: true }
  options.xaxis.axisTicks = { show: true }
  options.xaxis.labels = {
    ...options.xaxis.labels,
    show: true,
    rotate: 0,
    hideOverlappingLabels: true,
    style: {
      fontSize: "12px",
      fontFamily: "Almarai, sans-serif",
    },
    formatter: (value) => {
      const n = parseInt(value, 10)
      if (!n) return ""
      if (length <= 20) return String(n)
      const step = length > LONG_SURA ? 20 : 10
      if (n === 1 || n === length || n % step === 0) return String(n)
      return ""
    },
  }

  options.dataLabels.background = {
    enabled: true,
    foreColor: labelColor,
  }

  options.dataLabels.formatter = (value, opts) => {
    const verseIndex = rtlIndex(opts.dataPointIndex, length)
    if (verseIndex === point || matches.includes(verseIndex)) return ""
    if (length > LONG_SURA && verseIndex % LABEL_STEP !== 0) return ""
    return value
  }

  const colors = theme.current.value?.colors || theme.themes.value.light.colors
  const stroke = colors["on-highlight"]
  const hasWord = matches.includes(point)
  const discrete = matches
    .filter((index) => index !== point)
    .map((index) => ({
      seriesIndex: 0,
      dataPointIndex: rtlIndex(index, length),
      fillColor: colors.match,
      strokeColor: stroke,
      size: MATCH_SIZE,
      strokeWidth: 2,
    }))

  if (point >= 0 && point < length) {
    discrete.push({
      seriesIndex: 0,
      dataPointIndex: rtlIndex(point, length),
      fillColor: hasWord ? colors.highlight : SELECT_COLOR,
      strokeColor: stroke,
      size: MARKER_SIZE,
      strokeWidth: 2,
    })
  }

  if (!discrete.length) return options

  options.markers = {
    ...options.markers,
    size: [0.01],
    hover: {
      ...options.markers.hover,
      size: MARKER_SIZE + 4,
    },
    discrete,
  }
  return options
})
// The chart takes what the verse leaves of the page.
const card = ref(null)
const text = ref(null)
// 0 until it is measured: a chart that is resized while it is being made stays empty.
const height = ref(0)
let sizes = null
const measure = () => {
  const room = (card.value?.$el.clientHeight || 0) - (text.value?.$el.offsetHeight || 0) - 24
  if (room > 0 && Math.abs(room - height.value) > 8) height.value = Math.max(200, room)
}
onMounted(() => {
  sizes = new ResizeObserver(() => requestAnimationFrame(measure))
  for (const part of [card.value?.$el, text.value?.$el]) if (part) sizes.observe(part)
})
onUnmounted(() => sizes?.disconnect())

// The point nearest to the pointer is meant. A finger on the curve is no click everywhere.
let shownChart = null
let touched = null
const onTouchStart = ({ touches }) => (touched = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null)
const onTouchEnd = ({ changedTouches }) => {
  const from = touched
  touched = null
  const [{ clientX, clientY }] = changedTouches
  if (from && Math.hypot(clientX - from.x, clientY - from.y) <= 10) chooseAt({ clientX })
}
const chooseAt = ({ clientX }) => {
  const point = shownChart && nearestPoint({ clientX }, shownChart)
  if (point) handleClick(point.at)
}

const handleClick = (dataPointIndex) => {
  const verseIndex = rtlIndex(dataPointIndex, pointCount.value)
  if (verseIndex < 0) return
  const next = store.isWholeQuran ? firstVerses.value[verseIndex] : props.verses?.[verseIndex]
  if (!next) return
  store.setTarget(next)
}
</script>

<style scoped>
.freq-verse {
  max-height: 26dvh;
  overflow-y: auto;
  cursor: pointer;
  font-size: 1.2rem;
  line-height: 1.8;
}

:deep(.apexcharts-tooltip) {
  overflow: visible;
  white-space: normal !important;
}

:deep(.freq-tip) {
  background: rgb(var(--v-theme-background));
  border: 1px solid rgba(var(--v-theme-on-surface), 0.16);
  border-radius: 4px;
  padding: 8px 12px;
  max-width: 320px;
}

:deep(.freq-tip > div:first-child) {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  overflow: hidden;
}

:deep(.freq-tip-stats) {
  margin-top: 4px;
  font-size: 12px !important;
  line-height: 1.4;
  opacity: 0.7;
}
</style>
