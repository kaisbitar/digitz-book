<!-- The results of a word or a phrase: what was searched, and the workspace under it. -->
<template>
  <div class="d-flex flex-column words-list-page">
    <WordsListHeader :selectedTarteel="selectedTarteel" class="words-list-header mb-1 flex-grow-0">
      <v-btn
        size="small"
        :variant="note || nearNote ? 'tonal' : 'text'"
        :prepend-icon="note || nearNote ? 'mdi-note-text-outline' : 'mdi-pencil-outline'"
        @click="isNoteOpen = true"
      >
        {{ nearNote ? t("ملاحظتي على {word}", { word: nearNote.word }) : t("ملاحظتي") }}
      </v-btn>
      <div v-if="!smAndDown" class="d-flex ga-2">
        <v-btn
          v-for="{ key, label, icon } in PANELS"
          :key="key"
          size="small"
          :variant="panels[key] ? 'tonal' : 'text'"
          :prepend-icon="icon"
          :aria-pressed="panels[key]"
          @click="togglePanel(key)"
        >
          {{ label }}
        </v-btn>
      </div>
    </WordsListHeader>
    <UserNote v-model="isNoteOpen" :word="(note || nearNote)?.word || typed" />

    <NearWords
      v-if="selectedTarteel.near || twins.length"
      :near="selectedTarteel.near"
      :twins="twins"
      @pick="tarteelStore.requestSearch($event)"
      @pick-twin="select($event.item)"
    />

    <v-btn
      v-if="isAsked"
      class="align-self-start mb-2"
      size="small"
      variant="tonal"
      prepend-icon="mdi-creation-outline"
      :to="{ name: 'ask', query: { q: typed } }"
    >
      {{ t("يبدو سؤالًا: اسأل المساعد") }}
    </v-btn>

    <!-- The searched word is also the name of a sura. -->
    <v-btn
      v-if="place"
      class="align-self-start mb-2"
      size="small"
      variant="tonal"
      prepend-icon="mdi-book-open-outline"
      :to="{ name: 'sura', params: { suraNumber: place.sura, verseIndex: 1 } }"
    >
      {{ placeTitle(place) }}
    </v-btn>

    <div class="tarteel-overview-overflow flex-grow-1 d-flex flex-column">
      <AutoWordList
        :items="listItems"
        :selected-word="shown?.word"
        :word="selectedTarteel.inputText"
        :root="selectedTarteel.wordRoot || ''"
        :paginated-items="paginatedItems"
        :verses="shown?.verses || []"
        :attached="!!shown?.attached"
        :show-words="panels.words"
        :show-tools="panels.tools"
        :is-group="!!shown?.isGroup"
        :loose="!!shown?.loose"
        :marked="marked"
        :more="wider?.verses.length || 0"
        :exact="isPhrase && !!shown?.exact"
        :targeted-verse-index="targetedVerseIndex"
        :handle-infinite-scroll="handleInfiniteScroll"
        @select="select"
        @more="select(wider)"
        @hide="hide"
        @reach="emit('reach', $event)"
        @verse-selected="handleSelectedVerse"
      />
    </div>

    <v-snackbar :model-value="!!hidden" :timeout="8000" @update:model-value="hidden = null">
      {{ t("أُخفيت «{word}» من القائمة.", { word: hidden?.name }) }}
      <template #actions>
        <v-btn variant="tonal" @click="undo">{{ t("تراجع") }}</v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useDisplay } from "vuetify"
import { t } from "@/i18n"
import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { useAuthStore } from "@/stores/authStore"
import { useNotesStore } from "@/stores/notesStore"
import { isQuestion } from "@/utils/questions"
import { useTarteelStore } from "@/stores/TarteelStore"
import { ALL_FORMS, formInVerse } from "@/utils/allForms"
import { findForm, formKey, listedForms } from "@/utils/chosenForm"
import { formGroups, wholeGroup } from "@/utils/formGroups"
import { placeOf } from "@/utils/looseText"
import { spelledPlainly } from "@/utils/nearWords"
import { isSameWord } from "@/utils/sameWord"
import { placeTitle } from "@/utils/suraUtils"
import { withoutVowels } from "@/utils/typedSearch"
import { withVowels, writtenForm } from "@/utils/writtenForm"
import NearWords from "@/components/Tarteel/NearWords.vue"
import UserNote from "@/components/UserNote.vue"

const route = useRoute()
const router = useRouter()
const store = useStore()
const dataStore = useDataStore()
const notes = useNotesStore()
const tarteelStore = useTarteelStore()

const props = defineProps({
  selectedTarteel: { type: Object, required: true },
  paginatedItems: { type: Array, default: () => [] },
  targetedVerseIndex: { type: [String, Number], default: 0 },
  handleInfiniteScroll: { type: Function, default: () => {} },
})
const emit = defineEmits(["verseSelected", "reach"])

const typed = computed(() => (props.selectedTarteel?.inputText || "").trim())
const isPhrase = computed(() => typed.value.includes(" "))
// Not over verses that say it word for word: هل أتاك حديث الغاشية.
const isAsked = computed(
  () => useAuthStore().isAuthenticated && isQuestion(typed.value) && !!props.selectedTarteel.results?.[0]?.loose,
)
const place = computed(() => placeOf(typed.value, dataStore.getQuranIndex))
const shown = computed(() => tarteelStore.getSelectedRatl)

const { smAndDown, width } = useDisplay()
const PANELS = [
  { key: "words", label: t("الكلمات"), icon: "mdi-format-list-bulleted" },
  { key: "tools", label: t("الأدوات"), icon: "mdi-book-alphabet" },
]
// Three columns need a wide window; the reader's own choice stays.
const panels = computed(() => ({ words: true, tools: width.value >= 1200, ...store.getPanels }))
const togglePanel = (key) =>
  store.updatePreferences({ panels: { ...store.getPanels, [key]: !panels.value[key] } })

const isNoteOpen = ref(false)
const note = computed(() => notes.getNoteByWord(typed.value))
// The same word in another spelling, الصلاة beside الصلوة: it is named, so that nobody
// writes a second note without knowing of the first.
const nearNote = computed(() => {
  if (note.value || isPhrase.value) return null
  // As it was typed, and as the text writes it: الصلوة is الصلوٰة there.
  const spellings = [typed.value, shown.value?.group === "exact" ? writtenForm(shown.value) : ""]
  return notes.mine.find(({ word }) => spellings.some((spelling) => isSameWord(word, spelling)))
})
// Back from the login: the note the reader wanted to write.
onMounted(() => {
  if (route.query.open !== "note" && store.opens !== "note") return
  store.opens = ""
  isNoteOpen.value = true
  if (route.query.open) router.replace({ query: { ...route.query, open: undefined } })
})

// The word list needs the root and search term to label its groups
const listItems = computed(() => {
  const items = [...(props.selectedTarteel.results || [])]
  items.wordRoot = props.selectedTarteel.wordRoot
  items.word = props.selectedTarteel.inputText
  return items
})

// Other words that are typed the same: أَلَمْ beside الم, إلى beside الي.
const MOST_TWINS = 3
const softly = (word) => word.replace(/^(.[\u064B-\u0650\u0652]*)\u0651/, "$1")
const twins = computed(() => {
  if (isPhrase.value) return []
  return listItems.value
    .filter((item) => item.group === "other" && spelledPlainly(item.word) === spelledPlainly(typed.value))
    .sort((a, b) => b.verses.length - a.verses.length)
    .map((item) => ({ word: withVowels(item), count: item.verses.length, item }))
    // مَّنَّ is مَنَّ after a word that ends in ن.
    .reduce((list, item) => {
      const same = list.find(({ word }) => softly(word) === softly(item.word))
      if (same) same.count += item.count
      else list.push(item)
      return list
    }, [])
    .slice(0, MOST_TWINS)
})

// ---- The form on screen. The address names it, so it is found again. ----
const search = () => ({ typed: typed.value, root: props.selectedTarteel.wordRoot })
const select = (item) => {
  const key = formKey(item)
  tarteelStore.selectForm(key)
  const { isDefault } = findForm(props.selectedTarteel.results, key, search())
  router.replace({ query: { ...route.query, form: isDefault ? undefined : key } })
  // No verse was chosen, so none is marked as the one the reader comes from.
  if (item?.verses[0]) store.setTarget({ ...item.verses[0], tarteel: "" })
}

// The same with something in front of it: beside the one verse with جبال stand thirty with
// الجبال and والجبال. They are offered, not hidden. Of a phrase the search has found them.
const wider = computed(() => {
  if (shown.value?.wider) return shown.value.wider
  const { results = [], wordRoot = "" } = props.selectedTarteel
  if (!shown.value || shown.value.isGroup || !wordRoot || isPhrase.value) return null
  const line = formGroups(listedForms(results), wordRoot).find(({ items }) => items.some(({ word }) => word === shown.value.word))
  const whole = line?.items.length > 1 && wholeGroup(line)
  return whole && whole.verses.length > shown.value.verses.length ? whole : null
})

// A form can be put aside, and brought back.
const hidden = ref(null)
// Not after another word was typed: the forms belong to the word they were found for.
watch(typed, () => (hidden.value = null))
const hide = (item) => {
  const { selectedTarteel: from } = props
  hidden.value = { from, results: from.results, name: writtenForm(item), key: formKey(shown.value) }
  from.results = from.results.filter(({ word }) => word !== item.word)
  // What was open stays open without it; if it was the form itself, the nearest one opens.
  select(findForm(from.results, hidden.value.key, search()).item)
}
const undo = () => {
  const { from, results, key } = hidden.value
  from.results = results
  hidden.value = null
  if (from === props.selectedTarteel) select(findForm(results, key, search()).item)
}

// ---- What is marked in the verses ----
// The words of the chosen form as whole words: من is not a part of يؤمنون.
const marked = computed(() => {
  if (!shown.value) return null
  let words = shown.value.marked
  if (shown.value.word === ALL_FORMS) {
    words = listItems.value.filter(({ group }) => group !== "other").map(({ word }) => word)
  } else if (!words) words = isPhrase.value ? null : [shown.value.word]
  // The same letters can be another word, listed under its vowels: مَنَّ is not مِن.
  return words && Object.assign([...words], { not: listItems.value.map(({ word }) => word).filter((word) => !words.includes(word)) })
})

// The word to mark in the sura: the one that stands in this verse, as the text writes it.
const handleSelectedVerse = (verse) => {
  const { word, marked: forms, loose } = shown.value || {}
  if (loose) {
    // The phrase does not stand there as typed: mark its longest word instead.
    const words = verse.verseText.split(" ")
    const [longest] = words
      .map((other) => (forms.includes(other) ? withoutVowels(other) : withoutVowels(other).replace(/\u0670/g, "")))
      .filter((other, at) => forms.includes(other) || forms.includes(words[at]))
      .sort((a, b) => b.length - a.length)
    return emit("verseSelected", { verse, word: longest })
  }
  const all = props.selectedTarteel.results
  const several = word === ALL_FORMS ? all : forms && all.filter((item) => forms.includes(item.word))
  const own = several ? formInVerse(several, verse) : word
  emit("verseSelected", { verse, word: isPhrase.value ? own : withoutVowels(writtenForm(all.find((item) => item.word === own))) || own })
}
</script>

<style scoped>
/* Fill the space under the app bar; only the word groups scroll */
.words-list-page {
  height: calc(100dvh - var(--v-layout-top) - 32px);
  overflow: hidden;
}

/* A phone held sideways: the search bar shows the word, the verses need the room. */
@media (max-height: 480px) {
  .words-list-page {
    height: calc(100dvh - var(--v-layout-top) - 16px);
    margin-top: -12px;
  }
  .words-list-header :deep(h1),
  .words-list-header :deep(.metric) {
    display: none !important;
  }
}

.tarteel-overview-overflow {
  min-height: 0;
  overflow: hidden;
}
</style>
