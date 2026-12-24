<!-- A search that found nothing: say so, and offer a way on. -->
<template>
  <div class="text-center mx-auto pt-12 px-4 no-results">
    <v-icon size="48" class="text-medium-emphasis">mdi-magnify-close</v-icon>
    <h2 class="text-h6 mt-3">{{ t("لا توجد نتائج لـ «{word}» في القرآن.", { word }) }}</h2>
    <template v-if="suggestions.length">
      <p class="text-body-2 text-medium-emphasis mt-4 mb-2">{{ t("هل تقصد:") }}</p>
      <div class="d-flex flex-wrap justify-center ga-2" dir="rtl">
        <v-chip v-for="item in suggestions" :key="item" color="primary" variant="tonal" @click="emit('pick', item)">
          {{ item }}
        </v-chip>
      </div>
    </template>
    <p v-else class="text-body-2 text-medium-emphasis mt-2">
      {{ t("جرّب جزءًا من الكلمة أو كلمة واحدة من العبارة.") }}
    </p>
  </div>
</template>

<script setup>
import { t } from "@/i18n"

defineProps({
  word: { type: String, required: true },
  suggestions: { type: Array, default: () => [] },
})
const emit = defineEmits(["pick"])
</script>

<style scoped>
.no-results {
  max-width: 480px;
  overflow-wrap: anywhere;
}
</style>
