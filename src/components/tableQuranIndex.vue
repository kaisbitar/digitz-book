<template>
  <v-navigation-drawer
    :model-value="drawerState"
    @update:model-value="updateDrawerState"
    :width="drawerWidth"
    location="end"
  >
    <div class="d-flex align-center ga-1 px-2 index-tools">
      <AppInputField
        class="flex-grow-1"
        variant="outlined"
        bg-color="surface"
        density="compact"
        :modelValue="search"
        :fieldPlaceHolder="t('ابحث عن سورة')"
        :dataToShow="indexData.length - 1"
        type="QuranCount"
        @update:modelValue="updateSearchValue"
      />
      <!-- The name and the verses are enough to find a sura; the other counts fold away. -->
      <v-btn
        class="flex-shrink-0 px-2"
        size="small"
        :variant="showCounts ? 'tonal' : 'text'"
        :append-icon="showCounts === isEnglish ? 'mdi-chevron-left' : 'mdi-chevron-right'"
        :aria-expanded="showCounts"
        :title="t('الكلمات والحروف والموضع في المصحف')"
        @click="store.updatePreferences({ indexCounts: !showCounts })"
      >
        {{ t("الأعداد") }}
      </v-btn>
    </div>

    <Table
      :isIndexItem="true"
      class="index-container"
      :class="{ tight: showCounts && display.xs.value }"
      :activeItemClass="'active-index-item'"
      :tableData="indexData"
      :tableInputText="search"
      :tableHeaders="indexHeaders"
      :fieldPlaceHolder="t('السور')"
      :activeItemKey="targetedFileName"
      :dimFileNames="matchingSuras"
      :tableHeight="'calc(100dvh - var(--v-layout-top, 56px) - 64px - 8px)'"
      @rowClicked="handleSelectedSura"
    />
  </v-navigation-drawer>
</template>

<script setup>
import { isEnglish, t } from "@/i18n"
import { ref, computed, watch, onMounted } from "vue"
import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { useRouter } from "vue-router"
import { useWindow } from "@/mixins/window"
import { useInputFiltering } from "@/mixins/inputFiltering"
import { useDisplay } from "vuetify"
import { createArabicPattern } from "@/utils/arabicUtils"
import { useTarteelStore } from "@/stores/TarteelStore"
const { scrollToActiveItem } = useWindow()
const { updateSearchValue, search } = useInputFiltering()

const router = useRouter()
const store = useStore()
const dataStore = useDataStore()
const tarteelStore = useTarteelStore()
const display = useDisplay()

const drawerState = computed(() => store.getIndexDrawer)

const updateDrawerState = (value) => {
  store.setIndexDrawer(value)
}

const indexData = computed(() => dataStore.getQuranIndex)
// Open or folded, as the reader left it.
const showCounts = computed(() => !!store.userPreferences.indexCounts)
const indexHeaders = computed(() => (showCounts.value ? allHeaders : allHeaders.slice(0, 3)))
const drawerWidth = computed(() => {
  if (!showCounts.value) return 290
  return Math.min(500, display.width.value - 16)
})
const allHeaders = [
  { title: t("رقم"), key: "index" }, //Must be called index
  { title: t("السورة"), key: "suraName" },
  { title: t("الآيات"), key: "numberOfVerses" },
  { title: t("كلمات"), key: "numberOfWords" },
  { title: t("حروف"), key: "numberOfLetters" },
  { title: t("مصحف"), key: "verseNumberToQuran" },
]
const QuranOneFile = computed(() => dataStore.getOneQuranFile)
const activeRoute = computed(() => router.currentRoute.value.name)
const targetedFileName = computed(() => {
  return store.getTarget.fileName
})

const searchedWord = computed(() => {
  if (activeRoute.value === "sura") return (store.getTarget?.tarteel || "").trim()
  const selected = (tarteelStore.getSelectedTarteel?.inputText || "").trim()
  if (selected) return selected
  return (store.getTarget?.tarteel || "").trim()
})

const matchingSuras = computed(() => {
  const word = searchedWord.value
  if (!word) return null
  const verses = QuranOneFile.value
  if (!verses?.length) return null

  const regex = createArabicPattern(word)
  const names = new Set()
  for (const verse of verses) {
    if (!regex.test(verse.verseText)) continue
    names.add(verse.fileName)
  }
  return names
})

const isMobile = computed(() => {
  return display.mobile.value
})

const verseForSura = (fileName) => {
  const verses = (QuranOneFile.value || []).filter(
    (item) => item.fileName === fileName,
  )
  if (!verses.length) return null

  const first = verses.find((item) => item.verseIndex === 1) || verses[0]
  const word = searchedWord.value
  if (!word) return first

  const regex = createArabicPattern(word)
  return verses.find((item) => regex.test(item.verseText)) || first
}

const handleSelectedSura = async (sura) => {
  if (isMobile.value) store.setIndexDrawer(false)
  updateSearchValue("")
  if (sura.fileName === "000المصحف") {
    store.setTarget({ fileName: "000المصحف" })
    if (activeRoute.value !== "sura") router.push({ name: "sura" })
    return
  }

  const verse = verseForSura(sura.fileName)
  if (!verse) return

  // Picking a sura no longer forces the sura-text tab: the sura column keeps
  // whatever tab the reader was already on (letters, frequency, همس, ...).
  const word = searchedWord.value
  const query = word ? { tarteel: word } : {}
  await router.push({
    name: "sura",
    params: {
      suraNumber: parseInt(verse.fileName, 10),
      verseIndex: verse.verseIndex,
    },
    query,
  })

  scrollToActiveItem(".active-verse-text", ".sura-text-container")
}

watch(targetedFileName, () => {
  scrollToActiveItem(`.active-index-item`, `.index-container .v-table__wrapper`)
})

onMounted(() => {
  scrollToActiveItem(".active-index-item", ".index-container .v-table__wrapper")
})
</script>

<style>
.index-container .v-table__wrapper {
  overflow-x: hidden !important;
}

.index-container .v-table__wrapper td,
.index-container .v-table__wrapper th {
  padding-inline: 10px !important;
}

/* All six columns on a phone. */
.index-container.tight .v-table__wrapper td,
.index-container.tight .v-table__wrapper th {
  padding-inline: 5px !important;
  font-size: 0.85rem;
}

.index-tools {
  height: 64px;
}

.index-tools .v-input__append {
  display: none;
}

.index-tools .v-field {
  font-size: 0.875rem;
}
</style>
