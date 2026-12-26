<template>
  <v-dialog v-model="isOpen" fullscreen scrollable>
    <v-layout>
      <v-app-bar density="compact">
        <v-app-bar-title>{{ t('تدبري لـ ({word})', { word }) }}</v-app-bar-title>
        <template v-slot:append>
          <v-btn icon="mdi-close" :aria-label="t('إغلاق')" @click="isOpen = false" />
        </template>
      </v-app-bar>

      <v-main class="bg-background note-page">
        <v-container fluid class="fill-height pa-0">
          <v-row no-gutters style="height: 100%">
            <v-col cols="12" md="6" class="border-e">
              <div class="meanings" dir="rtl" lang="ar">
                <WordMeaning :word="word" :isWordMeaningOpen="true" />
              </div>
            </v-col>

            <v-col cols="12" md="6" class="pa-4" order="first" order-md="last">
              <LoginNotice v-if="!auth.isAuthenticated">
                {{ t("ملاحظاتك متاحة بعد تسجيل الدخول.") }}
              </LoginNotice>
              <template v-else>
                <v-textarea
                  v-model="noteText"
                  :label="t('أضف ملاحظتك')"
                  rows="4"
                  max-rows="16"
                  auto-grow
                />
                <v-btn color="primary" :disabled="!noteText.trim()" @click="saveNote">
                  {{ currentNote ? t('تحديث') : t('حفظ') }}
                </v-btn>
                <span v-if="currentNote" class="text-caption text-medium-emphasis ms-3">
                  {{ day(currentNote.updated_at || currentNote.created_at) }}
                </span>
              </template>
            </v-col>
          </v-row>
        </v-container>
      </v-main>
    </v-layout>
  </v-dialog>
</template>

<script setup>
import { locale, t } from "@/i18n"
import { ref, computed, watch } from "vue"
import { useAuthStore } from "@/stores/authStore"
import { useNotesStore } from "@/stores/notesStore"
import LoginNotice from "@/components/Auth/LoginNotice.vue"

const props = defineProps({
  word: {
    type: String,
    required: true,
  },
  modelValue: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(["update:modelValue"])

const isOpen = computed({
  get: () => props.modelValue,
  set: (value) => emit("update:modelValue", value),
})

const auth = useAuthStore()
const notesStore = useNotesStore()
const currentNote = computed(() => notesStore.getNoteByWord(props.word))
const noteText = ref("")

watch(
  () => [props.word, currentNote.value],
  () => (noteText.value = currentNote.value?.note || ""),
  { immediate: true },
)

const saveNote = () => {
  notesStore.save(props.word, noteText.value.trim())
  isOpen.value = false
}

const day = (date) => new Date(date).toLocaleDateString(locale === "en" ? "en-GB" : "ar")
</script>

<style scoped>
.note-page {
  height: 100dvh;
  overflow-y: auto;
}

/* Beside the note the dictionaries scroll by themselves; under it, on a phone,
   the whole window does. */
@media (min-width: 960px) {
  .meanings {
    height: calc(100dvh - 48px);
    overflow-y: auto;
  }
}
</style>
