<!-- What a letter does in its place, as one line from right to left. The words under it say the
     same, so it is hidden from a screen reader. -->
<template>
  <svg v-if="drawing" class="drawing" :viewBox="drawing.box" aria-hidden="true">
    <g>
      <template v-for="(mark, i) in drawing.marks" :key="i">
        <circle v-if="mark.r" :cx="mark.cx" :cy="mark.cy" :r="mark.r" v-bind="mark.look" />
        <path v-else :d="mark.d" v-bind="mark.look" />
      </template>
    </g>
    <circle :cx="drawing.start[0]" :cy="drawing.start[1]" r="2.5" />
    <circle :cx="drawing.end.x" :cy="drawing.end.y" :r="drawing.end.r" :fill-opacity="drawing.end.faint" />
  </svg>
</template>

<script setup>
import { computed } from "vue"
import { drawingOf } from "@/utils/letterDrawing"

const props = defineProps({ letter: { type: String, required: true }, place: { type: Number, required: true } })
const drawing = computed(() => drawingOf(props.letter, props.place))
</script>

<style scoped>
.drawing {
  display: block;
  width: 100%;
  max-width: 186px;
  color: rgb(var(--v-theme-primary));
  fill: currentColor;
}
.drawing g {
  stroke: currentColor;
  stroke-opacity: 0.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
