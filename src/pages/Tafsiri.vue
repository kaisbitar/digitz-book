<!-- Tadabbur: the reader's own notes. A note opens to be read and changed, and leads to the
     verses it is about. -->
<template>
  <div class="page-scroll">
    <v-container style="max-width: 820px">
      <div class="d-flex align-center flex-wrap ga-2 mb-3">
        <h1 class="text-h5">{{ t("تدبري") }}</h1>
        <span v-if="notes.length" class="text-body-2 text-medium-emphasis">{{ t("الملاحظات: {n}", { n: notes.length }) }}</span>
      </div>

      <LoginNotice v-if="!auth.isAuthenticated">{{ t("ملاحظاتك متاحة بعد تسجيل الدخول.") }}</LoginNotice>

      <div v-else-if="!notes.length" class="text-center pa-6">
        <p class="text-h6" dir="rtl" lang="ar">{{ invitation }}</p>
        <p class="text-body-1 text-medium-emphasis mt-4">
          {{ t("ابحث عن كلمة أو افتح بوابة، واكتب ما تراه بزر «ملاحظتي».") }}
        </p>
        <div class="d-flex justify-center flex-wrap ga-2 mt-4">
          <v-btn variant="tonal" color="primary" prepend-icon="mdi-magnify" to="/">{{ t("ابحث") }}</v-btn>
          <v-btn variant="tonal" color="primary" prepend-icon="mdi-door" to="/bawabat">{{ t("بوابات") }}</v-btn>
        </div>
      </div>

      <template v-else>
        <v-text-field
          v-if="notes.length > 5 || query"
          v-model="query"
          :label="t('ابحث في ملاحظاتك')"
          :dir="query ? 'auto' : undefined"
          prepend-inner-icon="mdi-magnify"
          density="compact"
          variant="outlined"
          clearable
          hide-details
          class="mb-3"
        />
        <p v-if="!shown.length" class="text-medium-emphasis">{{ t("لا ملاحظة تطابق بحثك.") }}</p>
        <v-card v-for="note in shown" :key="note.word" variant="outlined" class="mb-3">
          <v-card-title class="d-flex align-center ga-2">
            <span dir="auto" class="text-wrap">{{ note.word }}</span>
            <span class="text-caption text-medium-emphasis ms-auto">{{ day(note.updated_at || note.created_at) }}</span>
          </v-card-title>
          <v-card-text class="note text-body-1 py-0">
            <div :class="{ short: isLong(note) && !query && !unfolded.includes(note.word) }">{{ note.note }}</div>
            <v-btn v-if="isLong(note) && !query" variant="text" size="small" class="px-0" @click="unfold(note)">
              {{ unfolded.includes(note.word) ? t("أقل") : t("المزيد") }}
            </v-btn>
          </v-card-text>
          <v-card-actions class="flex-wrap">
            <v-btn variant="tonal" color="primary" prepend-icon="mdi-magnify" :to="placeOfNote(note)">{{ t("آياتها") }}</v-btn>
            <v-btn prepend-icon="mdi-pencil-outline" @click="edit(note)">{{ t("غيّرها") }}</v-btn>
            <v-spacer />
            <v-btn icon="mdi-delete-outline" size="small" :aria-label="t('احذف ملاحظة {word}', { word: note.word })" @click="notesStore.remove(note.word)" />
          </v-card-actions>
        </v-card>
      </template>
    </v-container>

    <UserNote v-if="selected" v-model="isOpen" :word="selected.word" :to="placeOfNote(selected)" />
  </div>
</template>

<script setup>
import { computed, ref } from "vue"
import { locale, t } from "@/i18n"
import { useReturn } from "@/hooks/useWayBack"
import { useAuthStore } from "@/stores/authStore"
import { useDataStore } from "@/stores/dataStore"
import { useNotesStore } from "@/stores/notesStore"
import { GATES } from "@/utils/gates"
import { holds } from "@/utils/looseText"
import { shownText } from "@/utils/verseText"
import LoginNotice from "@/components/Auth/LoginNotice.vue"
import UserNote from "@/components/UserNote.vue"

const auth = useAuthStore()
const notesStore = useNotesStore()
const dataStore = useDataStore()

// Sura 38, verse 29, from the text itself: a verse is never typed into the code.
const invitation = computed(() => {
  const verse = dataStore.getOneQuranFile.find(
    ({ fileName, verseIndex }) => parseInt(fileName, 10) === 38 && verseIndex === 29,
  )
  return verse ? shownText(verse) : ""
})

const notes = computed(() => notesStore.mine)
const query = ref("")
useReturn("notes", { page: "tafsiri", state: { query } })
const shown = computed(() => {
  const typed = (query.value || "").trim()
  if (!typed) return notes.value
  // A note can be in any language; `holds` reads Arabic only.
  const isWanted = holds(typed)
  return notes.value.filter(({ word, note }) => {
    const text = `${word} ${note}`
    return text.toLowerCase().includes(typed.toLowerCase()) || isWanted(text)
  })
})

// A note stands on a gate (its two names) or on a word that was searched.
const placeOfNote = ({ word }) => {
  const gate = GATES.find(({ label }) => label === word)
  return gate
    ? { name: "bawabat", query: { gate: gate.key } }
    : { name: "tarteel", query: { view: "list", q: word } }
}

// A long note shows its beginning, so that the next ones stay in reach.
const LONG = 600
const isLong = ({ note }) => note.length > LONG || note.split("\n").length > 10
const unfolded = ref([])
const unfold = ({ word }) =>
  (unfolded.value = unfolded.value.includes(word) ? unfolded.value.filter((other) => other !== word) : [...unfolded.value, word])

const selected = ref(null)
const isOpen = ref(false)
const edit = (note) => {
  selected.value = note
  isOpen.value = true
}

const day = (date) => new Date(date).toLocaleDateString(locale === "en" ? "en-GB" : "ar")
</script>

<style scoped>
.note > div {
  /* Each line in the direction of its own language. */
  unicode-bidi: plaintext;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.short {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 8;
  overflow: hidden;
}
</style>
