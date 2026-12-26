<!-- The reader's own note on a word or a gate, beside what the dictionaries say. Closing
     keeps what was written: nobody loses a thought because they forgot a button. -->
<template>
  <v-dialog :model-value="modelValue" fullscreen scrollable :aria-label="title" @update:model-value="close">
    <v-layout>
      <v-app-bar density="compact">
        <v-app-bar-title>{{ title }}</v-app-bar-title>
        <template v-slot:append>
          <v-btn v-if="to" variant="text" size="small" prepend-icon="mdi-magnify" :to="to" :aria-label="t('آياتها')" @click="close">
            <span class="d-none d-sm-inline">{{ t("آياتها") }}</span>
          </v-btn>
          <v-btn icon="mdi-close" :aria-label="t('إغلاق')" @click="close" />
        </template>
      </v-app-bar>

      <v-main class="bg-background note-page">
        <v-container fluid class="fill-height pa-0">
          <v-row no-gutters style="height: 100%">
            <v-col cols="12" md="6" class="border-e">
              <div class="meanings" dir="rtl" lang="ar">
                <WordMeaning :word="word" />
              </div>
            </v-col>

            <v-col cols="12" md="6" class="pa-4" order="first" order-md="last">
              <LoginNotice v-if="!auth.isAuthenticated" :opens="to ? '' : 'note'">
                {{ t("ملاحظاتك متاحة بعد تسجيل الدخول.") }}
              </LoginNotice>
              <template v-else>
                <v-textarea
                  v-model="noteText"
                  :label="currentNote ? t('ملاحظتك') : t('أضف ملاحظتك')"
                  :autofocus="canHover"
                  dir="auto"
                  rows="4"
                  max-rows="16"
                  auto-grow
                />
                <div class="d-flex align-center flex-wrap ga-2">
                  <v-btn color="primary" :disabled="!noteText.trim()" @click="close">{{ t("احفظ وأغلق") }}</v-btn>
                  <v-btn v-if="currentNote" variant="text" color="error" prepend-icon="mdi-delete-outline" @click="remove">
                    {{ t("احذف") }}
                  </v-btn>
                  <span v-if="currentNote" class="text-caption text-medium-emphasis ms-auto">
                    {{ day(currentNote.updated_at || currentNote.created_at) }}
                  </span>
                </div>
                <p class="text-caption text-medium-emphasis mt-2 mb-0">
                  {{ currentNote && !noteText.trim() ? t("الملاحظة الفارغة لا تُحفظ، وتبقى السابقة. للحذف اضغط «احذف».") : t("تُحفظ ملاحظتك في هذا المتصفح وحده، أيضًا حين تغلق النافذة.") }}
                </p>
              </template>
            </v-col>
          </v-row>
        </v-container>
      </v-main>
    </v-layout>
  </v-dialog>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue"
import { locale, t } from "@/i18n"
import { useAuthStore } from "@/stores/authStore"
import { useNotesStore } from "@/stores/notesStore"
import LoginNotice from "@/components/Auth/LoginNotice.vue"

const props = defineProps({
  word: { type: String, required: true },
  modelValue: { type: Boolean, default: false },
  // Where the verses of the word are, when the note is opened from somewhere else.
  to: { type: Object, default: null },
})
const emit = defineEmits(["update:modelValue"])

const canHover = window.matchMedia("(hover: hover)").matches
const title = computed(() => t("تدبري لـ ({word})", { word: props.word }))

const auth = useAuthStore()
const notesStore = useNotesStore()
const currentNote = computed(() => notesStore.getNoteByWord(props.word))
const noteText = ref("")
// Whose note it is. When the login ends in another tab, what was written is kept for them.
let writer = auth.email
watch(
  () => auth.email,
  (email) => {
    if (!email) keep()
    writer = email
  },
  { flush: "sync" },
)
// What was stored when the field was last filled from it.
let stored = ""
const fill = () => (noteText.value = stored = currentNote.value?.note || "")
watch([() => props.word, () => props.modelValue], fill, { immediate: true })
// Changed in another window: taken over, unless the reader is writing here.
watch(
  () => currentNote.value?.note,
  () => noteText.value === stored && fill(),
)

// The keyboard goes back to where the note was opened.
let opener = null
watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) opener = document.activeElement
    else setTimeout(() => opener?.isConnected && opener.focus?.({ preventScroll: true }), 300)
  },
  { flush: "sync" },
)

const keep = () => {
  const text = noteText.value.trim()
  // An emptied field is no wish to delete: for that there is a button.
  if (props.modelValue && text && text !== stored.trim()) notesStore.save(props.word, text, writer)
}
const close = () => {
  keep()
  // Not stored: the window stays open with the text, and a message says why.
  if (notesStore.saveFailed && noteText.value.trim() !== stored.trim()) return
  emit("update:modelValue", false)
}
// The browser is closed, or a phone puts the page away: the text is kept as well.
const onHide = () => document.visibilityState === "hidden" && keep()
onMounted(() => {
  document.addEventListener("visibilitychange", onHide)
  window.addEventListener("pagehide", keep)
})
onUnmounted(() => {
  document.removeEventListener("visibilitychange", onHide)
  window.removeEventListener("pagehide", keep)
})
const remove = () => {
  notesStore.remove(props.word)
  noteText.value = ""
  emit("update:modelValue", false)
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
