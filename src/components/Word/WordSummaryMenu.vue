<template>
  <v-bottom-sheet
    v-if="isPhone"
    :model-value="modelValue"
    @update:model-value="emit('update:modelValue', $event)"
    @after-enter="summary?.focus()"
  >
    <v-card rounded="t-xl" style="--word-room: min(38dvh, 440px)">
      <WordSummary v-if="word" ref="summary" :key="word" :word="word" @more="more" @close="close">
        <template #header><slot name="header" /></template>
        <template #context><slot name="context" /></template>
      </WordSummary>
    </v-card>
  </v-bottom-sheet>
  <v-menu
    v-else
    :model-value="modelValue"
    :target="place.target"
    :location="place.location"
    offset="6"
    scroll-strategy="reposition"
    :close-on-content-click="false"
    @update:model-value="emit('update:modelValue', $event)"
    @after-enter="summary?.focus()"
  >
    <v-card
      width="400"
      max-width="94vw"
      elevation="8"
      rounded="lg"
      :style="{ '--word-room': `${place.room}px` }"
      @keydown.enter.stop
    >
      <WordSummary v-if="word" ref="summary" :key="word" :word="word" @more="more" @close="close">
        <template #header><slot name="header" /></template>
        <template #context><slot name="context" /></template>
      </WordSummary>
    </v-card>
  </v-menu>
</template>

<script setup>
import { computed, onUnmounted, ref, watch } from "vue"
import { useDisplay } from "vuetify"
import WordSummary from "@/components/Word/WordSummary.vue"
import { useBackCloses } from "@/hooks/useWayBack"
import { useWordSearch } from "@/hooks/useWordSearch"

// A dropdown beside the word, never over it, with one action: search it like the main bar.
const props = defineProps({
  modelValue: Boolean,
  word: { type: String, default: "" },
  // The element of the word, or { rect, node } for words that have no element: where it
  // stands on the screen, and the text it is part of.
  target: { type: Object, default: undefined },
})
const emit = defineEmits(["update:modelValue"])
const close = () => emit("update:modelValue", false)
useBackCloses(() => props.modelValue, close)

// Only real phones get a sheet. Vuetify's `mobile` includes most laptops.
const { width, height } = useDisplay()
const isPhone = computed(() => width.value < 600)

// Where there is more room: under the word or above it. What the card has besides its
// scrolling part (head, button) is about 150 pixels high.
const AROUND = 150
const HEADER = 64
const LEAST = 90
const MOST = 440
const place = computed(() => {
  const element = props.target instanceof Element ? props.target : null
  const rect = props.modelValue && (element?.getBoundingClientRect() || props.target?.rect)
  if (!rect) return { target: element || [0, 0], location: "bottom", room: MOST }
  const [above, below] = [rect.top - HEADER, height.value - rect.bottom]
  const isBelow = below >= above || below > AROUND + MOST
  // A phone held sideways: no room under or above, so the card stands beside the word.
  if (Math.max(above, below) < AROUND + LEAST) {
    const middle = rect.left + rect.width / 2
    const isRight = middle < width.value / 2
    return {
      target: element || [isRight ? rect.right : rect.left, rect.top + rect.height / 2],
      location: isRight ? "right" : "left",
      room: Math.max(LEAST, height.value - AROUND - 24),
    }
  }
  return {
    target: element || [rect.left + rect.width / 2, isBelow ? rect.bottom : rect.top],
    location: isBelow ? "bottom" : "top",
    room: Math.min(MOST, Math.max(LEAST, (isBelow ? below : above) - AROUND)),
  }
})

const { searchWord } = useWordSearch()
const summary = ref(null)
const more = () => {
  close()
  searchWord(props.word)
}

const scrollerOf = (node) => {
  let part = node instanceof Element ? node : node?.parentElement
  while (part && !(part.scrollHeight > part.clientHeight && /auto|scroll/.test(getComputedStyle(part).overflowY))) {
    part = part.parentElement
  }
  return part
}
// The word scrolls away under the card: then the card has nothing to say there.
const onScroll = (event) => {
  if (!isPhone.value && !event.target.closest?.(".v-overlay")) close()
}
watch(
  () => props.modelValue,
  (isOpen) => {
    const element = props.target instanceof Element ? props.target : null
    if (isOpen) {
      // The sheet covers the lower part of a phone: lift the word above it.
      const rect = element?.getBoundingClientRect() || props.target?.rect
      const scroller = isPhone.value && rect && scrollerOf(element || props.target.node)
      const top = scroller && Math.max(HEADER, scroller.getBoundingClientRect().top) + 28
      if (scroller && rect.top > top) scroller.scrollBy({ top: rect.top - top, behavior: "smooth" })
      setTimeout(() => props.modelValue && document.addEventListener("scroll", onScroll, { capture: true, passive: true }), 400)
      return
    }
    document.removeEventListener("scroll", onScroll, { capture: true })
    // Back to the word for the keyboard, unless something else was clicked meanwhile.
    if (element) setTimeout(() => {
      const { activeElement: now } = document
      if (!now || now === document.body || now.closest(".v-overlay")) element.focus({ preventScroll: true })
    }, 60)
  },
)
onUnmounted(() => document.removeEventListener("scroll", onScroll, { capture: true }))
</script>
