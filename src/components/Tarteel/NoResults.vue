<!-- A search that found nothing: say so, and offer a way on. -->
<template>
  <div class="text-center mx-auto pt-12 px-4 no-results">
    <v-icon size="48" class="text-medium-emphasis">mdi-magnify-close</v-icon>
    <h1 class="text-h6 mt-3" role="status">{{ nowhere ? whyNowhere(nowhere) : t("لا توجد نتائج لـ «{word}» في القرآن.", { word }) }}</h1>
    <v-btn
      v-if="nowhere?.sura"
      class="mt-3"
      color="primary"
      variant="tonal"
      prepend-icon="mdi-book-open-outline"
      :to="{ name: 'sura', params: { suraNumber: nowhere.sura, verseIndex: 1 } }"
    >
      {{ suraTitle(nowhere.name) }}
    </v-btn>
    <v-btn v-if="auth.isAuthenticated && isQuestion(word)" class="mt-3" color="primary" variant="tonal" prepend-icon="mdi-creation-outline" :to="{ name: 'ask', query: { q: word } }">
      {{ t("يبدو سؤالًا: اسأل المساعد") }}
    </v-btn>
    <template v-if="suggestions.length">
      <p class="text-body-2 text-medium-emphasis mt-4 mb-2">{{ t("هل تقصد:") }}</p>
      <div class="d-flex flex-wrap justify-center ga-2" dir="rtl">
        <v-chip v-for="item in suggestions" :key="item" color="primary" variant="tonal" @click="emit('pick', item)">
          {{ item }}
        </v-chip>
      </div>
    </template>
    <p v-else-if="!nowhere" class="text-body-2 text-medium-emphasis mt-2">
      {{ t("جرّب جزءًا من الكلمة أو كلمة واحدة من العبارة.") }}
    </p>
  </div>
</template>

<script setup>
import { t } from "@/i18n"
import { useAuthStore } from "@/stores/authStore"
import { isQuestion } from "@/utils/questions"
import { suraTitle, whyNowhere } from "@/utils/suraUtils"

defineProps({
  word: { type: String, required: true },
  suggestions: { type: Array, default: () => [] },
  // A place that the Quran has not: { suras } or { name, sura, verses }.
  nowhere: { type: Object, default: null },
})
const emit = defineEmits(["pick"])
const auth = useAuthStore()
</script>

<style scoped>
.no-results {
  max-width: 480px;
  overflow-wrap: anywhere;
}
</style>
