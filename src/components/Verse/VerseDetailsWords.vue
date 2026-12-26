<template>
  <div
    v-for="({ word, parts }, index) in words"
    :key="index"
    class="word ml-0 mr-1"
    :class="{ 'border bg-secondary-highlight': index === chosen && currentWord === word }"
    lang="ar"
    role="button"
    tabindex="0"
    :aria-label="t('ملخص {word}', { word })"
    @click="handleWordClick(word, index, $event)"
    @keydown.enter.prevent.stop="handleWordClick(word, index, $event)"
    @keydown.space.prevent.stop="handleWordClick(word, index, $event)"
  >
    <span v-for="(part, at) in parts" :key="at" :class="{ 'highlight-match': part.isMarked }">{{ part.text }}</span>
  </div>
</template>

<script setup>
import { t } from "@/i18n"
import { matcherOf } from "@/utils/arabicUtils"

const props = defineProps({
  verse: {
    type: String,
    required: true,
  },
  inputText: {
    type: String,
    required: false,
    default: "",
  },
  currentWord: {
    type: String,
    required: false,
  },
  // The verses of the sura.
  verses: { type: Array, default: () => [] },
})
const emit = defineEmits(["update:currentWord"])

// The words of the verse, each in its parts: what the searched word marks, and the rest.
const words = computed(() => {
  // As in the sura: a whole word there is a whole word here.
  const places = matcherOf(props.inputText, props.verses.length ? props.verses : [{ verseText: props.verse }]).find(props.verse)
  let start = 0
  return props.verse.split(" ").map((word) => {
    const from = start
    start += word.length + 1
    const parts = []
    let at = 0
    for (const [first, last] of places) {
      const [a, b] = [Math.max(first - from, at), Math.min(last - from, word.length)]
      if (a >= b) continue
      if (a > at) parts.push({ text: word.slice(at, a) })
      parts.push({ text: word.slice(a, b), isMarked: true })
      at = b
    }
    if (at < word.length) parts.push({ text: word.slice(at) })
    return { word, parts }
  })
})

// The element goes with the word, so the summary can open next to it. The same word can
// stand in the verse twice: only the one that was chosen is framed.
const chosen = ref(-1)
const handleWordClick = (word, index, event) => {
  chosen.value = index
  emit("update:currentWord", word, event.currentTarget)
}
</script>

<style lang="scss">
.word {
  display: inline-block;
  margin: 0 4px;
  cursor: pointer;
  font-size: 1.35rem;
  line-height: 1.9;
}
</style>
