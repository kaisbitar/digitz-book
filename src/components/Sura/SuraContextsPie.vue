<template>
  <div>
    <svg
      class="pie"
      :viewBox="`0 0 ${WIDTH} ${height}`"
      role="group"
      :aria-label="t('توزيع السياقات في السورة')"
    >
      <g
        v-for="slice in slices"
        :key="slice.key"
        class="slice"
        :class="{ faded: active && active.key !== slice.key }"
        role="button"
        tabindex="0"
        :aria-label="`${slice.name}، ${percent(slice)}`"
        :aria-pressed="pinnedKey === slice.key"
        @mouseenter="preview(slice.key)"
        @focus="preview(slice.key)"
        @click="pin(slice.key)"
        @keydown.enter.prevent="pin(slice.key)"
      >
        <path :d="slice.path" :fill="slice.color" class="arc" />
        <polyline :points="slice.leader" class="leader" :stroke="slice.color" />
        <text
          :x="slice.labelX"
          :y="slice.labelY"
          :text-anchor="slice.isRight ? 'start' : 'end'"
          dominant-baseline="middle"
          class="label"
          :class="{ 'label-active': active?.key === slice.key }"
        >
          <tspan
            v-for="(line, i) in linesOf(slice.name)"
            :key="i"
            :x="slice.labelX"
            :y="slice.labelY + (i - (linesOf(slice.name).length - 1) / 2) * 12"
          >{{ line }}</tspan>
        </text>
      </g>
      <text :x="WIDTH / 2" :y="height / 2 - 7" text-anchor="middle" class="total">
        {{ active ? percent(active) : total }}
      </text>
      <text :x="WIDTH / 2" :y="height / 2 + 13" text-anchor="middle" class="label share" :direction="isEnglish ? 'ltr' : 'rtl'">
        {{ active ? t('{count} من {total}', { count: active.count, total }) : t('آية') }}
      </text>
    </svg>

    <div class="details">
      <template v-if="active">
        <div class="d-flex align-center ga-2">
          <v-icon icon="mdi-circle" size="12" :color="active.color" />
          <span class="font-weight-bold">{{ active.name }}</span>
        </div>
        <div class="text-caption mb-2">{{ active.lens }}</div>
        <button
          v-for="passage in active.passages"
          :key="passage.from"
          type="button"
          class="passage d-flex ga-3 py-1 w-100"
          @click="emit('go-to-verse', passage.from)"
        >
          <span class="text-caption text-medium-emphasis range">
            {{ passage.range }}
          </span>
          <span class="text-caption">{{ passage.title }}</span>
        </button>
      </template>
      <div v-else class="text-caption text-medium-emphasis text-center pt-4">
        {{ canHover ? t('مرّر على سياق لترى معناه وآياته، أو اضغط لتثبيته.') : t('اضغط على سياق لترى معناه وآياته.') }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { isEnglish, t } from "@/i18n"
import { computed, ref } from "vue"

const canHover = window.matchMedia("(hover: hover)").matches

const props = defineProps({ themes: { type: Array, required: true } })
const emit = defineEmits(["go-to-verse"])

const WIDTH = 360
const OUTER = 68
const INNER = 38
// English names are longer: they stand in two lines.
const ROW = isEnglish ? 27 : 21
const MOST_LETTERS = 14
const linesOf = (name) => {
  if (!isEnglish || name.length <= MOST_LETTERS) return [name]
  const words = name.split(" ")
  const first = []
  while (words.length > 1 && [...first, words[0]].join(" ").length <= MOST_LETTERS) first.push(words.shift())
  return first.length ? [first.join(" "), words.join(" ")] : [name]
}
const FULL_TURN = Math.PI * 2

const previewKey = ref(null)
const pinnedKey = ref(null)
const active = computed(() => {
  const key = pinnedKey.value || previewKey.value
  return props.themes.find((theme) => theme.key === key) || null
})
const total = computed(() =>
  props.themes.reduce((sum, theme) => sum + theme.count, 0),
)

// A pinned slice ignores hover, so the pointer can travel to its verses.
const preview = (key) => {
  if (!pinnedKey.value) previewKey.value = key
}
const pin = (key) => {
  previewKey.value = key
  pinnedKey.value = pinnedKey.value === key ? null : key
}

const percent = ({ share }) =>
  share < 0.01 ? t("أقل من 1%") : `${Math.round(share * 100)}%`

const height = computed(() =>
  Math.max(190, (Math.ceil(props.themes.length / 2) + 1) * ROW + 24),
)

const point = (angle, radius) => [
  WIDTH / 2 + radius * Math.sin(angle),
  height.value / 2 - radius * Math.cos(angle),
]

const arcPath = (start, end) => {
  const large = end - start > Math.PI ? 1 : 0
  const [x1, y1] = point(start, OUTER)
  const [x2, y2] = point(end, OUTER)
  const [x3, y3] = point(end, INNER)
  const [x4, y4] = point(start, INNER)
  return `M${x1} ${y1}A${OUTER} ${OUTER} 0 ${large} 1 ${x2} ${y2}L${x3} ${y3}A${INNER} ${INNER} 0 ${large} 0 ${x4} ${y4}Z`
}

// Names stand in one column per side, so they never collide.
const placeSide = (side, isRight) => {
  const labelX = WIDTH / 2 + (isRight ? 94 : -94)
  const bottom = height.value - 14
  const sorted = [...side].sort((a, b) => a.y - b.y)
  let previous = 14 - ROW
  return sorted.map((arc, i) => {
    const lowest = bottom - (sorted.length - 1 - i) * ROW
    const labelY = Math.max(Math.min(arc.y, lowest), previous + ROW)
    previous = labelY
    const leader = [
      point(arc.middle, OUTER + 2),
      point(arc.middle, OUTER + 9),
      [labelX + (isRight ? -5 : 5), labelY],
    ].join(" ")
    return { ...arc, isRight, labelX, labelY, leader }
  })
}

const layout = (rotation) => {
  let end = rotation
  const arcs = props.themes.map((theme) => {
    const start = end
    end += theme.share * FULL_TURN
    const stop = Math.min(end, start + FULL_TURN - 0.0001)
    const middle = (start + stop) / 2
    const y = point(middle, OUTER)[1]
    return { ...theme, middle, y, path: arcPath(start, stop) }
  })
  const isRight = ({ middle }) => middle % FULL_TURN <= Math.PI
  const placed = [
    ...placeSide(arcs.filter(isRight), true),
    ...placeSide(arcs.filter((arc) => !isRight(arc)), false),
  ]
  const overflow = Math.max(...placed.map((arc) => arc.labelY)) > height.value
  const cost = placed.reduce((sum, arc) => sum + Math.abs(arc.labelY - arc.y), 0)
  return { placed, cost: cost + (overflow ? 1e6 : 0) }
}

// Turns the pie to the angle where the names sit closest to their slices.
const slices = computed(() => {
  let best = layout(0)
  for (let step = 1; step < 120; step++) {
    const candidate = layout((step / 120) * FULL_TURN)
    if (candidate.cost < best.cost - 1) best = candidate
  }
  return best.placed
})
</script>

<style scoped>
/* Keeps text-anchor physical; the Arabic names still shape right to left. */
.pie {
  display: block;
  width: 100%;
  direction: ltr;
}

.slice {
  cursor: pointer;
  outline: none;
  transition: opacity 0.15s ease;
}

.slice.faded {
  opacity: 0.4;
}

.arc {
  stroke: rgb(var(--v-theme-surface));
  stroke-width: 2;
}

.slice:focus-visible .arc {
  stroke: rgb(var(--v-theme-on-surface));
}

.leader {
  fill: none;
  stroke-width: 1;
}

.label {
  fill: rgb(var(--v-theme-on-surface));
  font-size: 12px;
}

.label-active {
  font-weight: 700;
}

.total {
  fill: rgb(var(--v-theme-on-surface));
  font-size: 18px;
  font-weight: 700;
  dominant-baseline: middle;
}

.details {
  height: 190px;
  overflow-y: auto;
}

.passage {
  text-align: start;
}

.passage:hover,
.passage:focus-visible {
  background: rgb(var(--v-theme-active-row));
}

.range {
  flex: 0 0 56px;
}
</style>
