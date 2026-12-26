<template>
  <div class="sura-header d-flex align-center flex-wrap position-relative">
    <div class="d-flex align-center ga-1">
      <v-btn
        icon="mdi-chevron-up"
        :aria-label="t('السورة السابقة')"
        :title="t('السورة السابقة')"
        :disabled="!hasSura(-1)"
        variant="tonal"
        size="small"
        @click="goToSura(-1)"
      />
      <v-btn
        icon="mdi-chevron-down"
        :aria-label="t('السورة التالية')"
        :title="t('السورة التالية')"
        :disabled="!hasSura(1)"
        variant="tonal"
        size="small"
        @click="goToSura(1)"
      />
      <h1 class="font-weight-bold text-h5 sura-title">{{ suraTitle(target.suraName) }}</h1>
    </div>
    <slot name="actions" />
    <div
      v-if="!hideControls && (!hideSearch || isTyping)"
      class="sura-header-input"
      @focusin="isTyping = true"
      @focusout="isTyping = $event.currentTarget.contains($event.relatedTarget)"
    >
      <SuraInputField
        :search="search"
        :placeholderText="placeholderText"
        :badgeContent="badgeContent"
        :inputIndex="inputIndex"
        :isPart="isPart"
        @update:search="emit('update:search', $event)"
        @enter="emit('enter')"
        @navigate-up="emit('navigate-up')"
        @navigate-down="emit('navigate-down')"
      />
    </div>
    <v-btn
      v-if="searchedWord && !hideControls && !isFromResults"
      icon="mdi-database-search-outline"
      :aria-label="t('نتائج {word}', { word: searchedWord })"
      :title="t('نتائج {word}', { word: searchedWord })"
      variant="tonal"
      size="small"
      @click="openSearchedWord"
    />
  </div>
</template>

<script setup>
import { t } from "@/i18n"
import { computed, ref } from "vue"
import { useWayBack } from "@/hooks/useWayBack"
import { useDataStore } from "@/stores/dataStore"
import { useStore } from "@/stores/appStore"
import { useTarteelStore } from "@/stores/TarteelStore"
import { useRouter } from "vue-router"
import { suraTitle } from "@/utils/suraUtils"

const router = useRouter()
const dataStore = useDataStore()
const store = useStore()
const tarteelStore = useTarteelStore()
const { before } = useWayBack()

const props = defineProps({
  search: String,
  placeholderText: String,
  badgeContent: String,
  inputIndex: [String, Number],
  isPart: Boolean,
  hideControls: Boolean,
  // The text page shows the search only while a word is marked in it.
  hideSearch: Boolean,
})

const emit = defineEmits([
  "navigate-up",
  "navigate-down",
  "update:search",
  "enter",
])

// An emptied field stays while the reader is in it, to type another word.
const isTyping = ref(false)

// The whole Quran has no neighbour.
const hasSura = (offset) => {
  if (store.isWholeQuran) return false
  const next = Number(suraNumber.value) + offset
  return next >= 1 && !!tableQuranIndex.value?.[next]
}
const goToSura = (offset) => {
  if (!hasSura(offset)) return
  const next = Number(suraNumber.value) + offset

  const query = { ...router.currentRoute.value.query }
  router.push({
    name: "sura",
    params: { suraNumber: next, verseIndex: 1 },
    query,
  })
}

// The way back in the header leads to these results already.
const isFromResults = computed(() => {
  const { name, query } = before.value
  const word = searchedWord.value.trim()
  if (name !== "tarteel" || !query.q) return false
  if (word === query.q || word === query.form) return true
  const from = tarteelStore.getStoredTarteels.find((item) => (item.inputText || "").trim() === query.q)
  return !!from?.results?.some((result) => result.word === word)
})

// To the search this word came from, or a new search for it.
const openSearchedWord = () => {
  const word = searchedWord.value.trim()
  if (!word) return
  const from = [...tarteelStore.getStoredTarteels]
    .reverse()
    .find(
      (item) =>
        (item.inputText || "").trim() === word ||
        item.results?.some((result) => result.word === word),
    )
  tarteelStore.setLiveLetter(null)
  tarteelStore.showSearch(router, { word: (from?.inputText || word).trim(), form: word, marks: !!from?.marks })
}

const tableQuranIndex = computed(() => dataStore.getQuranIndex)
const target = computed(() => store.getTarget)
const searchedWord = computed(() => target.value?.tarteel || "")
const suraNumber = computed(() => {
  const numberPart = target.value.fileName
    .replace(/[ء-٩]/g, "")
    .replace(/\s/g, "")
  return parseInt(numberPart, 10).toString()
})

const suraKeyValues = computed(
  () => tableQuranIndex.value[suraNumber.value] || tableQuranIndex.value[1],
)

import { useDisplay } from "vuetify"

const display = useDisplay()

const formattedMetrics = computed(() => {
  const allCounts = [
    { value: suraKeyValues.value.numberOfVerses, label: t("أية") },
    // { value: suraKeyValues.value.numberOfWords, label: t("كلمة") },
    // { value: suraKeyValues.value.numberOfLetters, label: t("حرف") },
  ]

  return display.xs.value ? [allCounts[0]] : allCounts
})
</script>

<style scoped>
/* On the narrowest phones the title and its buttons share one line. */
@media (max-width: 380px) {
  .sura-title {
    font-size: 1.05rem !important;
  }
  .sura-header :deep(.v-btn--icon.v-btn--size-small) {
    width: 34px;
    height: 34px;
  }
}

.sura-header {
  gap: 4px 8px;
}

.sura-header-input {
  width: 350px;
  margin-inline-start: auto;
}

/* Phone keeps the back button at the far left, beside the input */
@media (max-width: 600px) {
  .sura-header > .v-btn {
    order: 1;
  }
  .sura-header-input {
    order: 2;
    flex: 1 1 100%;
    width: 100%;
    margin-inline-start: 0;
  }
}
</style>
