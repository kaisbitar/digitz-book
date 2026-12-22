<template>
  <div
    v-for="(word, index) in verseWords"
    :key="index"
    class="word ml-0 mr-1"
    :class="currentWord === word ? 'border bg-secondary-highlight' : ''"
    role="button"
    tabindex="0"
    :aria-label="t('ملخص {word}', { word })"
    @click="handleWordClick(word, $event)"
    @keydown.enter.prevent.stop="handleWordClick(word, $event)"
    @keydown.space.prevent.stop="handleWordClick(word, $event)"
  >
    <span v-html="marked(word)"></span>
  </div>
</template>

<script setup>
import { t } from "@/i18n"
import { useInputFiltering } from "@/mixins/inputFiltering"

const { highlight } = useInputFiltering()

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
})
const emit = defineEmits(["update:currentWord"])

const verseWords = computed(() => props.verse.split(" "))

const marked = (word) => {
  const input = props.inputText?.trim()
  if (!input) return word

  const tokens = input.split(/\s+/)
  for (const token of tokens) {
    const result = highlight(word, token)
    if (result && result !== word) return result
  }
  return word
}

// The element goes with the word, so the summary can open next to it.
const handleWordClick = (word, event) => {
  emit("update:currentWord", word, event.currentTarget)
}
</script>

<style lang="scss">
.word {
  display: inline-block;
  margin: 0 4px;
  cursor: pointer;
  font-size: 1.09rem;
}
</style>
