<!-- What a letter does in its place, or the letters of a root together, as one line from right to
     left. The words under it say the same, so it is hidden from a screen reader. -->
<template>
  <svg v-if="drawing" class="drawing" :viewBox="`0 0 ${drawing.width} ${drawing.height + (names.length ? size + 6 : 0)}`" :style="{ maxWidth: `${drawing.width}px` }" aria-hidden="true">
    <g>
      <template v-for="(mark, i) in drawing.marks" :key="i">
        <circle v-if="mark.r" :cx="mark.cx" :cy="mark.cy" :r="mark.r" v-bind="mark.look" />
        <path v-else :d="mark.d" v-bind="mark.look" />
      </template>
    </g>
    <circle v-for="([x, y], i) in drawing.starts" :key="i" :cx="x" :cy="y" r="2.5" />
    <circle :cx="drawing.end.x" :cy="drawing.end.y" :r="drawing.end.r" :fill-opacity="drawing.end.faint" />
    <text v-for="(name, i) in names" :key="i" :x="drawing.middles[i]" :y="drawing.height + size * 0.75" :font-size="size">{{ name }}</text>
  </svg>
</template>

<script setup>
import { computed } from "vue"
import { drawingOf, rootDrawing } from "@/utils/letterDrawing"

const props = defineProps({
  // One letter in its place …
  letter: { type: String, default: "" },
  place: { type: Number, default: 0 },
  // … or all of a root: [{ key, place, letter }]
  steps: { type: Array, default: null },
})
const drawing = computed(() => (props.steps ? rootDrawing(props.steps) : drawingOf(props.letter, props.place)))
const names = computed(() => (props.steps || []).map(({ letter }) => letter))
// Many letters are drawn smaller: their names stay readable.
const size = computed(() => Math.round(24 * Math.max(1, names.value.length / 3.5)))
</script>

<style scoped>
.drawing {
  display: block;
  width: 100%;
  color: rgb(var(--v-theme-primary));
  fill: currentColor;
}
.drawing g {
  stroke: currentColor;
  stroke-opacity: 0.85;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.drawing text {
  text-anchor: middle;
  fill: rgb(var(--v-theme-on-surface));
}
</style>
