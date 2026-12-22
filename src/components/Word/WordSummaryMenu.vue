<template>
  <v-bottom-sheet
    v-if="isPhone"
    :model-value="modelValue"
    @update:model-value="emit('update:modelValue', $event)"
    @after-enter="summary?.focus()"
  >
    <v-card rounded="t-xl">
      <WordSummary v-if="word" ref="summary" :key="word" :word="word" @more="more">
        <template #header><slot name="header" /></template>
        <template #context><slot name="context" /></template>
      </WordSummary>
    </v-card>
  </v-bottom-sheet>
  <v-menu
    v-else
    :model-value="modelValue"
    :target="target"
    location="bottom"
    offset="6"
    :scroll-strategy="Array.isArray(target) ? 'close' : 'reposition'"
    :close-on-content-click="false"
    @update:model-value="emit('update:modelValue', $event)"
    @after-enter="summary?.focus()"
  >
    <v-card
      width="330"
      max-width="94vw"
      elevation="8"
      rounded="lg"
      @keydown.enter.stop
    >
      <WordSummary v-if="word" ref="summary" :key="word" :word="word" @more="more">
        <template #header><slot name="header" /></template>
        <template #context><slot name="context" /></template>
      </WordSummary>
    </v-card>
  </v-menu>
</template>

<script setup>
import { computed, ref } from "vue"
import { useDisplay } from "vuetify"
import WordSummary from "@/components/Word/WordSummary.vue"
import { useWordSearch } from "@/hooks/useWordSearch"

// A dropdown under the word, with one action: search it like the main bar.
const props = defineProps({
  modelValue: Boolean,
  word: { type: String, default: "" },
  // An element, or a viewport point [x, y] for words that have no element.
  target: { type: [Object, Array], default: undefined },
})
const emit = defineEmits(["update:modelValue"])

// Only real phones get a sheet. Vuetify's `mobile` includes most laptops.
const { width } = useDisplay()
const isPhone = computed(() => width.value < 600)

const { searchWord } = useWordSearch()
const summary = ref(null)
const more = () => {
  emit("update:modelValue", false)
  searchWord(props.word)
}
</script>
