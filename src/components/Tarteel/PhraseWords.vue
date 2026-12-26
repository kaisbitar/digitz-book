<!-- The words of a phrase, to choose the one whose meaning or letters are shown. -->
<template>
  <div v-if="words.length > 1" class="d-flex flex-wrap ga-1 px-3 pt-3" dir="rtl" lang="ar">
    <v-chip
      v-for="(word, at) in words"
      :key="at"
      size="small"
      :variant="at === modelValue ? 'flat' : 'tonal'"
      :color="at === modelValue ? 'primary' : undefined"
      :aria-pressed="at === modelValue"
      @click="emit('update:modelValue', at)"
    >
      {{ word }}
    </v-chip>
  </div>
</template>

<script setup>
defineProps({
  words: { type: Array, required: true },
  // Which one is chosen.
  modelValue: { type: Number, default: 0 },
})
const emit = defineEmits(["update:modelValue"])
</script>
