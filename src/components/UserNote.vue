<template>
  <v-dialog v-model="isOpen" fullscreen>
    <v-layout>
      <v-app-bar density="compact">
        <v-app-bar-title>{{ t('تدبري لـ ({word})', { word }) }}</v-app-bar-title>
        <template v-slot:append>
          <v-btn icon="mdi-close" @click="isOpen = false" />
        </template>
      </v-app-bar>

      <v-main class="bg-background">
        <v-container fluid class="fill-height pa-0">
          <v-row no-gutters style="height: 100%">
            <v-col cols="12" md="6" class="border-e">
              <WordMeaning
                :word="word"
                class="px-4 chat-meaning-overflow"
                :isWordMeaningOpen="true"
                @meaningItemClick="handleMeaningItemClick"
              />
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

const handleMeaningItemClick = (item) => {
  const meaningText = `${item.word}: ${item.meaning} (${item.dictionary})`
  noteText.value += noteText.value ? `\n\n${meaningText}` : meaningText
}
</script>

<style scoped>
.chat-meaning-overflow {
  height: calc(100vh - 100px);
  overflow: auto;
}
</style>
