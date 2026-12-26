<!-- A deleted note can be brought back for a while, wherever it was deleted. -->
<template>
  <v-snackbar :key="notes.removed.length" :model-value="!!notes.removed.length" :timeout="8000" @update:model-value="notes.removed = []">
    {{ text }}
    <template #actions>
      <v-btn variant="tonal" @click="notes.restoreRemoved()">{{ t("تراجع") }}</v-btn>
    </template>
  </v-snackbar>
</template>

<script setup>
import { computed, watch } from "vue"
import { comma, t } from "@/i18n"
import { useAuthStore } from "@/stores/authStore"
import { useNotesStore } from "@/stores/notesStore"

const notes = useNotesStore()
// Only to whom they belong.
const auth = useAuthStore()
watch(() => auth.email, () => (notes.removed = []))
const text = computed(() => t("حُذفت ملاحظة «{word}».", { word: notes.removed.map(({ word }) => word).join(comma) }))
</script>
