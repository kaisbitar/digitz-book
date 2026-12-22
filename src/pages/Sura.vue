<template>
  <v-container fluid class="main-column sura-page px-2">
    <div class="sura-stage">
      <SuraBoard
        :tabs="tabs"
        :suraName="suraName"
        :suraWithTashkeel="suraWithTashkeel"
        :versesBasics="versesBasics"
        :chartFreqSeries="chartFreqSeries"
        @verseSelected="handleVerseSelectedOnTable"
      />
      <transition name="verses-slide">
        <VerseDetails
          v-if="showVerseDetails"
          :inputText="targetTarteel"
          @go-back="handleGoBack"
        />
      </transition>
    </div>
  </v-container>
</template>

<script setup>
import { t } from "@/i18n"
import { ref, computed, watch, onMounted } from "vue"
import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { useRouter } from "vue-router"
import { getMushafChartOptions } from "@/assets/mushafChartOptions"
import { prepareSuraData, prepareMushafData } from "@/utils/suraUtils"
import { processSuraNavigation } from "@/router/utils"

const router = useRouter()
const props = defineProps(["suraInputText"])
const store = useStore()
const dataStore = useDataStore()

const suraWithTashkeel = ref([])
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
const allVersesWithTashkeel = computed(() => dataStore.getAllVersesWithTashkeel)

const setSuraBasics = () => {
  startIndex.value = suraKeyValues.value.verseNumberToQuran - 1
  endIndex.value = suraKeyValues.value.numberOfVerses + startIndex.value
}

const fetchSuraDetails = async () => {
  // suraDetails.value = await store.getSuraDetails()
}

const showVerseDetails = computed(() => router.currentRoute.value.query.detail)

const handleVerseSelectedOnTable = (verse) => {
  const query = { ...router.currentRoute.value.query }
  if (query.tarteel) {
    verse.tarteel = query.tarteel
  }

  store.setTarget({
    ...verse,
  })

  router.replace({
    query: { ...router.currentRoute.value.query, detail: "true" },
  })
}

const handleGoBack = () => {
  const query = { ...router.currentRoute.value.query }
  delete query.detail
  router.replace({ query })
}

const isMobileView = computed(() => store.getVersesMobileView)

const tabs = computed(() => [
  {
    title: t("نص"),
    name: "suraText",
    icon: "mdi-text-box-outline",
    activeIcon: "mdi-text-box",
  },
  {
    title: t("تفصيل"),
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
    suraWithTashkeel.value = allVersesWithTashkeel.value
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
  suraWithTashkeel.value = allVersesWithTashkeel.value.slice(
    startIndex.value,
    endIndex.value,
  )
}

watch(fileName, prepareData)

// The address decides which sura and verse is open. On a fresh load the Quran
// data can land before or after this page mounts, so both paths apply it.
const applyAddress = () => {
  const route = router.currentRoute.value
  if (route.name !== "sura" || !oneQuranFile.value?.length) return
  processSuraNavigation(route)
}

watch(oneQuranFile, () => {
  applyAddress()
  prepareData()
})

// Back and forward between suras only change the params.
watch(() => {
  const { suraNumber, verseIndex } = router.currentRoute.value.params
  return `${suraNumber}/${verseIndex}`
}, applyAddress)

onMounted(() => {
  store.setActiveRoute("sura")
  applyAddress()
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

.sura-stage {
  position: relative;
  height: 100%;
}

/* Covers the sura. Stays out of the flow so the sura keeps its full height. */
.sura-stage > .verse-details-container {
  position: absolute;
  inset: 0;
  height: auto;
  z-index: 2;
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
