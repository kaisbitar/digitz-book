<template>
  <div class="d-flex mb-4">
    <v-btn
      v-if="!isWordMeaningOpen"
      icon="mdi-pencil-outline"
      variant="tonal"
      size="small"
      class="ml-auto d-block"
      @click="$emit('update:isUserNoteOpen', true)"
    />
    <div>
      <span class="text-h4 ml-4">{{ word }}</span>
      <AppHeaderMetrics :metrics="counts" />
    </div>

    <v-btn
      v-if="isWordMeaningOpen"
      icon="mdi-close"
      variant="tonal"
      size="small"
      class="mr-auto"
      @click="$emit('update:isWordMeaningOpen', false)"
    />
  </div>
</template>

<script setup>
import { t } from "@/i18n"
import { useDisplay } from "vuetify"
import { useCounting } from "@/mixins/counting"

const { calculateValue } = useCounting()

const props = defineProps({
  word: {
    type: String,
    required: true,
  },
  versesCount: {
    type: Number,
    required: true,
  },
  occurrenceCount: {
    type: Number,
    required: true,
  },
  isWordMeaningOpen: {
    type: Boolean,
    required: true,
  },
})

const display = useDisplay()
const counts = computed(() => {
  const allCounts = [
    { value: props.versesCount, label: t("آية") },
    { value: props.occurrenceCount, label: t("مرة") },
    { value: calculateValue(props.word), label: t("مرقوم") },
  ]

  return display.xs.value ? [allCounts[0]] : allCounts
})

defineEmits([
  "update:expanded",
  "update:isWordMeaningOpen",
  "update:isUserNoteOpen",
])
</script>
