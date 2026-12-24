<template>
  <div class="page-scroll">
  <v-container max-width="900">
    <v-row>
      <v-col cols="12">
        <v-card>
          <v-card-title tag="h1" class="text-h4">
            {{ t('تدبري') }}
            <v-chip class="mr-2" color="primary" size="small">
              {{ notesStore.mine.length }}
            </v-chip>
          </v-card-title>

          <v-card-text v-if="!auth.isAuthenticated">
            <LoginNotice>{{ t("ملاحظاتك متاحة بعد تسجيل الدخول.") }}</LoginNotice>
          </v-card-text>

          <v-card-text
            v-else-if="!notesStore.mine.length"
            class="text-center pa-8"
          >
            <v-icon size="64" color="grey">mdi-note-outline</v-icon>
            <div class="text-h6 mt-4">
              <span dir="rtl" lang="ar">{{ invitation }}</span>
            </div>
            <div class="text-body text-grey">
              {{ t('ابدأ بإضافة ملاحظاتك على كلمات القرآن') }}
            </div>
          </v-card-text>

          <template v-else>
            <v-list>
              <v-list-item
                v-for="note in notesStore.mine"
                :key="note.id"
                @click="editNote(note)"
                :ripple="true"
                class="cursor-pointer"
              >
                <template v-slot:prepend>
                  <v-icon>mdi-note-text-outline</v-icon>
                </template>

                <v-list-item-title class="text-h6 mb-1">
                  {{ note.word }}
                </v-list-item-title>

                <v-list-item-subtitle>
                  {{ truncateText(note.note, 100) }}
                </v-list-item-subtitle>

                <template v-slot:append>
                  <v-btn
                    icon="mdi-close"
                    :aria-label="t('احذف')"
                    variant="text"
                    size="small"
                    @click.stop="confirmDelete(note)"
                  ></v-btn>
                </template>
              </v-list-item>
            </v-list>
          </template>
        </v-card>
      </v-col>
    </v-row>

    <UserNote
      v-if="selectedNote"
      v-model="editDialog"
      :word="selectedNote.word"
    />
  </v-container>
  </div>
</template>

<script setup>
import { t } from "@/i18n"
import { computed, ref, watch } from "vue"
import { useAuthStore } from "@/stores/authStore"
import { useDataStore } from "@/stores/dataStore"
import { useNotesStore } from "@/stores/notesStore"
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
const editDialog = ref(false)
const selectedNote = ref(null)

const truncateText = (text, length) => {
  if (text.length <= length) return text
  return text.substring(0, length) + "..."
}

const editNote = (note) => {
  selectedNote.value = note
  editDialog.value = true
}

const confirmDelete = (note) => {
  if (confirm(t("هل أنت متأكد من حذف هذه الملاحظة؟"))) notesStore.remove(note.word)
}

watch(editDialog, (isOpen) => {
  if (!isOpen) {
    selectedNote.value = null
  }
})
</script>

<style scoped>
.cursor-pointer {
  cursor: pointer;
}
</style>
