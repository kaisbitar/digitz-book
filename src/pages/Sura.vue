<template>
  <v-container fluid class="main-column sura-page px-2">
    <div class="sura-stage">
      <!-- Under an open verse the sura can neither be reached nor read out. -->
      <div class="sura-under" :inert="isVerseOpen">
      <SuraBoard
        ref="board"
        :tabs="tabs"
        :suraName="suraName"
        :versesBasics="versesBasics"
        :chartFreqSeries="chartFreqSeries"
        @verseSelected="openVerse"
      />
      </div>
      <transition name="verses-slide">
        <VerseDetails
          v-if="isVerseOpen"
          :inputText="targetTarteel"
          :verses="versesBasics"
          @go-back="closeVerse"
          @open-in-sura="openInSura"
        />
      </transition>
    </div>
  </v-container>
</template>

<script setup>
import { t } from "@/i18n"
import { ref, computed, nextTick, watch, onMounted } from "vue"
import { useRoute } from "vue-router"
import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { getMushafChartOptions } from "@/assets/mushafChartOptions"
import { prepareSuraData, prepareMushafData } from "@/utils/suraUtils"
import { useSuraAddress } from "@/hooks/useSuraAddress"
import { useReturn } from "@/hooks/useWayBack"

const props = defineProps(["suraInputText"])
const route = useRoute()
const store = useStore()
const dataStore = useDataStore()

const startIndex = ref(null)
const endIndex = ref(null)
const suraTextArray = ref([])
const versesBasics = ref([])
const letterSeries = ref([{ data: [] }])
const versesSeries = ref([{ data: [] }])
const wordsSeries = ref([{ data: [] }])
const suraDetails = ref({})

const target = computed(() => store.getTarget)
const fileName = computed(() => target.value?.fileName || "001الفاتحة")
const suraNumber = computed(() => parseInt(target.value?.suraNumber))
const suraName = computed(() => target.value?.suraName)
const targetTarteel = computed(() => target.value?.tarteel || "")
const targetVerseIndex = computed(() => target.value?.verseIndex)

const tableQuranIndex = computed(() => dataStore.getQuranIndex)
const suraKeyValues = computed(
  () => tableQuranIndex.value[suraNumber.value] || tableQuranIndex.value[1],
)
const mushafChartOptions = computed(() =>
  getMushafChartOptions(tableQuranIndex.value.length),
)
const chartFreqType = computed(() => store.getChartFreqType)
const chartFreqSeries = computed(() =>
  chartFreqType.value === "words" ? wordsSeries.value : letterSeries.value,
)

const oneQuranFile = computed(() => dataStore.getOneQuranFile)

const setSuraBasics = () => {
  startIndex.value = suraKeyValues.value.verseNumberToQuran - 1
  endIndex.value = suraKeyValues.value.numberOfVerses + startIndex.value
}

const fetchSuraDetails = async () => {
  // suraDetails.value = await store.getSuraDetails()
}

const board = ref(null)
const { isVerseOpen, openVerse, closeVerse, openInSura } = useSuraAddress({
  onArrive: () => board.value?.scrollToActiveVerse(),
})

// Back from another page: the tab the reader was on, though a search opens the text.
const tab = computed({ get: () => store.getActiveSuraTab, set: (name) => store.setActiveSuraTab(name) })
useReturn("sura-tab", { page: "sura", state: { tab } })

// The verse view is closed: the keyboard goes on in the text.
watch(isVerseOpen, async (isOpen) => {
  if (isOpen) return
  await nextTick()
  document.querySelector(".sura-text-container")?.focus({ preventScroll: true })
})

const tabs = computed(() => [
  {
    title: t("نص"),
    name: "suraText",
    icon: "mdi-text-box-outline",
    activeIcon: "mdi-text-box",
  },
  {
    title: t("الآيات"),
    name: "versesTab",
    icon: "mdi-view-list-outline",
    activeIcon: "mdi-view-list",
  },
  // {
  //   title: "جدول",
  //   name: "versesTab",
  //   icon: "mdi-table",
  //   activeIcon: "mdi-table-outline",
  // },
  {
    title: t("الحروف"),
    name: "letters",
    icon: "mdi-alphabetical-variant",
    activeIcon: "mdi-alphabetical-variant",
  },
  {
    title: t("تواتر"),
    name: "frequency",
    icon: "mdi-chart-line",
    activeIcon: "mdi-chart-areaspline",
  },
  {
    title: t("همس"),
    name: "hums",
    icon: "mdi-music-circle-outline",
    activeIcon: "mdi-music-circle",
  },
])

const prepareData = () => {
  // Runs again when the data has landed.
  if (!oneQuranFile.value?.length || !tableQuranIndex.value?.length) return
  setSuraBasics()
  fetchSuraDetails()
  if (fileName.value === "000المصحف") {
    prepareMushafData({
      oneQuranFile,
      versesBasics,
      suraTextArray,
      letterSeries,
      versesSeries,
      wordsSeries,
      tableQuranIndex,
    })
    return
  }
  prepareSuraData({
    oneQuranFile,
    startIndex,
    endIndex,
    versesBasics,
    suraTextArray,
    letterSeries,
    wordsSeries,
  })
}

watch(fileName, prepareData)

// For "continue reading" on the start page.
watch(
  () => [route.name, suraNumber.value, targetVerseIndex.value],
  ([page, sura, verse]) => {
    if (page === "sura" && sura) store.setLastRead({ sura, name: suraName.value, verse: Number(verse) || 1 })
  },
  { immediate: true },
)

watch(oneQuranFile, prepareData)

onMounted(() => {
  store.setActiveRoute("sura")
  prepareData()
})
</script>

<style lang="scss">
.back-btn .v-badge {
  margin-top: 10px;
  margin-bottom: 30px;
}

.sura-page.v-container {
  /* dvh, not vh: on a phone 100vh is the large viewport (toolbar hidden),
     which pushes the bottom tab bar behind the browser chrome. */
  height: calc(100vh - var(--v-layout-top));
  height: calc(100dvh - var(--v-layout-top));
  max-height: calc(100vh - var(--v-layout-top));
  max-height: calc(100dvh - var(--v-layout-top));
  padding-bottom: 0;
  overflow: hidden;
}

.sura-under {
  display: contents;
}

.sura-stage {
  /* Keeps the title's negative margin inside, so the stage ends at the screen. */
  display: flow-root;
  position: relative;
  height: 100%;
}

/* Covers the sura and its tab bar. Stays out of the flow so the sura keeps its
   full height. */
.sura-stage > .verse-details-container {
  position: absolute;
  /* Over the page's side padding too: the tab bar reaches into it. */
  inset: -12px -8px 0;
  padding-inline: 8px;
  height: auto;
  z-index: 5;
  background-color: rgb(var(--v-theme-background));
}

.verses-slide-enter-active,
.verses-slide-leave-active {
  transition: transform 0.35s ease;
}

.verses-slide-enter-from,
.verses-slide-leave-to {
  transform: translateY(100%);
}
</style>
