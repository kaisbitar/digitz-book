<template>
  <!-- Sits in the padding beside the text, so it never changes the lines. -->
  <div ref="margin" class="context-margin">
    <button
      v-for="mark in marks"
      :key="mark.passage.from"
      type="button"
      class="mark"
      :class="{ followed: mark.followed, faded: thread && !mark.followed }"
      :style="{ top: `${mark.top}px`, height: `${mark.height}px` }"
      :aria-label="t('الآيات {range}: {label}', { range: mark.range, label: mark.label })"
      :title="mark.label"
      @click="open(mark, $event)"
      @keydown.enter.stop
    >
      <span v-if="mark.height >= LEAST_FOR_NAME" class="mark-name">{{ mark.label }}</span>
    </button>

    <v-menu
      v-model="isOpen"
      :target="target"
      location="start"
      :close-on-content-click="false"
    >
      <v-card
        v-if="selected"
        width="300"
        max-width="86vw"
        class="pa-3"
        @keydown.enter.stop
      >
        <div class="text-caption text-medium-emphasis">
          {{ t('الآيات {range}', { range: selected.range }) }} · {{ selected.themeName }}
        </div>
        <div class="font-weight-bold mb-2">{{ selected.title }}</div>

        <template v-for="group in groups" :key="group.type">
          <div class="text-caption text-medium-emphasis">{{ group.title }}</div>
          <div class="d-flex flex-wrap ga-1 mb-2">
            <v-chip
              v-for="mention in group.mentions"
              :key="mention.id"
              size="small"
              variant="outlined"
              @click="follow(mention)"
            >
              {{ mention.type === "to" ? t('إلى {name}', { name: afterPreposition(mention.name) }) : mention.name }}
              <span class="text-medium-emphasis ms-1">
                <template v-if="mention.byName">· {{ t('من {name}', { name: afterPreposition(mention.byName) }) }}</template>
                · {{ mention.range }}
              </span>
            </v-chip>
          </div>
        </template>

        <div class="text-caption text-medium-emphasis">
          {{ t('اضغط اسمًا لتتبّع خيطه. اقتراح أولي، لم يُراجع بعد.') }}
        </div>
      </v-card>
    </v-menu>
  </div>
</template>

<script setup>
import { comma, t } from "@/i18n"
import { useBackCloses } from "@/hooks/useWayBack"
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch } from "vue"
import { afterPreposition, inThread } from "@/assets/contextMentions"

const props = defineProps({
  passages: { type: Array, required: true },
  thread: { type: Object, default: null },
  // The element that holds the verses, to measure where each passage runs.
  container: { type: Object, default: null },
})
const emit = defineEmits(["follow"])

const MIN_HEIGHT = 14
// Below this only the first letters would show. The name stands in the tooltip and the menu.
const LEAST_FOR_NAME = 34

const namesOf = (passage, type) => [
  ...new Set(passage.mentions.filter((m) => m.type === type).map((m) => m.name)),
]
const labelOf = (passage) =>
  [
    namesOf(passage, "prophet").join(comma),
    namesOf(passage, "to").map((name) => t("إلى {name}", { name: afterPreposition(name) })).join(comma),
  ]
    .filter(Boolean)
    .join(" · ")

const margin = ref(null)
const boxes = shallowRef([])
const measure = () => {
  const container = props.container
  if (!container || !margin.value) return
  // The margin starts above the verses, at the basmala: measure from itself.
  const origin = margin.value.getBoundingClientRect().top
  const verses = container.querySelectorAll(".verse-hit")
  const next = []
  let previous = 0
  for (const passage of props.passages) {
    const label = labelOf(passage)
    if (!label) continue
    // Only the verses that carry the names, not the whole passage.
    const from = Math.min(...passage.mentions.map((mention) => mention.from))
    const to = Math.max(...passage.mentions.map((mention) => mention.to))
    const first = verses[from - 1]?.getClientRects()[0]
    const rects = verses[to - 1]?.getClientRects()
    const last = rects?.[rects.length - 1]
    if (!first || !last) continue
    // Two marks can share a line: keep them apart.
    const top = Math.max(first.top - origin, previous)
    const height = Math.max(last.bottom - origin - top - 4, MIN_HEIGHT)
    previous = top + height + 2
    next.push({ passage, label, top, height, range: from === to ? `${from}` : `\u2066${from}-${to}\u2069` })
  }
  boxes.value = next
}

const marks = computed(() =>
  boxes.value.map((box) => ({ ...box, followed: inThread(box.passage, props.thread) })),
)

let frame = 0
const schedule = () => {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(measure)
}
let observer = null
const observe = () => {
  observer?.disconnect()
  if (!props.container) return
  observer = new ResizeObserver(schedule)
  observer.observe(props.container)
  schedule()
}
watch(() => props.container, observe)
watch(() => props.passages, async () => {
  await nextTick()
  schedule()
})
onMounted(() => {
  observe()
  document.fonts?.ready.then(schedule)
})
onUnmounted(() => {
  observer?.disconnect()
  cancelAnimationFrame(frame)
})

const isOpen = ref(false)
useBackCloses(() => isOpen.value, () => (isOpen.value = false))
const target = ref(undefined)
const selected = shallowRef(null)
const groups = computed(() =>
  [
    { type: "prophet", title: t("يُذكر") },
    { type: "to", title: t("النداء") },
  ]
    .map((group) => ({
      ...group,
      mentions: selected.value.mentions.filter(({ type }) => type === group.type),
    }))
    .filter((group) => group.mentions.length),
)
const open = (mark, event) => {
  const element = event.currentTarget
  const rect = element.getBoundingClientRect()
  selected.value = mark.passage
  // A tall mark can run past the screen: anchor to the point that was chosen.
  target.value = event.clientY
    ? [rect.left, event.clientY]
    : [rect.left, Math.max(rect.top, 80)]
  setTimeout(() => (isOpen.value = true))
}
const follow = ({ type, key }) => {
  isOpen.value = false
  emit("follow", { type, key })
}
</script>

<style scoped>
.context-margin {
  position: absolute;
  top: 0;
  bottom: 0;
  /* Just outside the text column, on the side where lines begin. */
  right: -18px;
  width: 16px;
  font-size: 11px;
}

@media (max-width: 600px) {
  .context-margin {
    right: -16px;
    width: 16px;
  }
}

.mark {
  position: absolute;
  inset-inline: 0;
  display: flex;
  justify-content: center;
  overflow: hidden;
  border-inline-start: 2px solid rgba(var(--v-theme-on-surface), 0.35);
  color: rgba(var(--v-theme-on-surface), 0.75);
  cursor: pointer;
}

.mark:hover,
.mark:focus-visible {
  background: rgb(var(--v-theme-active-row));
  color: rgb(var(--v-theme-on-surface));
}

.mark-name {
  writing-mode: vertical-rl;
  white-space: nowrap;
  /* Cut only along the line, or the dots under ي and ب go. */
  overflow-x: visible;
  overflow-y: clip;
  max-height: 100%;
  line-height: 18px;
}

.mark.followed {
  border-inline-start-width: 4px;
  border-inline-start-color: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-primary));
  font-weight: 700;
}

.mark.faded {
  opacity: 0.35;
}
</style>
