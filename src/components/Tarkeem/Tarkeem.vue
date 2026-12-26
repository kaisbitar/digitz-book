<template>
  <v-container class="page-scroll">
    <v-card>
      <AnalysisHeader
        :analysis-type="analysisType"
        @update:type="analysisType = $event"
      />

      <v-card-text>
        <v-data-table
          :headers="getHeaders"
          :items="tableData"
          v-model:page="page"
          v-model:items-per-page="perPage"
          hover
          class="elevation-1 duality"
          @click:row="(_event, { item }) => open(item)"
        >
          <template v-slot:item.place="{ item }">
            <!-- The way to the verse for the keyboard; a click on the row does the same. -->
            <button type="button">{{ item.suraName }} {{ item.verseIndex }}</button>
          </template>
          <template v-slot:item.verseText="{ item }">
            <VerseTextDisplay :item="item" />
          </template>
        </v-data-table>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script setup>
import { isEnglish, t } from "@/i18n"
import { ref, computed, watch, nextTick, onMounted } from "vue"
import { useRouter } from "vue-router"
import { useReturn } from "@/hooks/useWayBack"
import { useDataStore } from "@/stores/dataStore"
import {
  analyzeDuality,
  analyzeExactSequences,
  analyzeGoldenRatio,
  analyzeNumberDivisibility,
} from "@/utils/dualityUtils"

// Core state
const dataStore = useDataStore()
const analyzedVerses = ref([])
const analysisType = ref("exact")
const page = ref(1)
const perPage = ref(10)
useReturn("duality", { page: "duality-test", state: { analysisType, page, perPage } })
// The empty table goes back to its first page, until the verses are here.
const wantedPage = page.value

// Computed properties
const showDivisibilityColumns = computed(() =>
  ["nineteen", "divisibility"].includes(analysisType.value)
)

const getHeaders = computed(() => {
  const baseHeaders = [
    { title: t("الآية"), align: "start", key: "place", sortable: false, width: "110px" },
    {
      title: t("النص"),
      align: isEnglish ? "end" : "start",
      key: "verseText",
      sortable: false,
    },
  ]

  if (showDivisibilityColumns.value) {
    baseHeaders.push(
      {
        title: t("مجموع الحروف"),
        align: "center",
        key: "totalCount",
        sortable: true,
      },
      {
        title: analysisType.value === "nineteen" ? t("عامل 19") : t("القواسم"),
        align: "center",
        key: analysisType.value === "nineteen" ? "factor19" : "divisor",
        sortable: true,
      }
    )
  }

  return baseHeaders
})

const tableData = computed(() => {
  if (!analyzedVerses.value?.length) return []

  return analyzedVerses.value
    .filter((verse) => verse.patterns?.length > 0)
    .flatMap((verse) =>
      verse.patterns.map((pattern) => ({
        verseIndex: verse.verseIndex,
        suraNumber: parseInt(verse.fileName, 10),
        suraName: (verse.fileName || "").replace(/[0-9]/g, ""),
        words: verse.verseText.split(" "),
        firstIndices: pattern.firstIndices,
        secondIndices: pattern.secondIndices,
        firstLetterCount: pattern.firstLetterCount,
        secondLetterCount: pattern.secondLetterCount,
        difference: pattern.difference,
        totalCount: pattern.totalCount,
        factor19: pattern.factor19,
        divisor: pattern.divisor,
      }))
    )
})

const router = useRouter()
const open = ({ suraNumber, verseIndex }) => router.push({ name: "sura", params: { suraNumber, verseIndex } })

const ANALYSES = {
  exact: analyzeExactSequences,
  duality: analyzeDuality,
  nineteen: analyzeGoldenRatio,
  divisibility: analyzeNumberDivisibility,
}
const analyze = () => {
  const verses = dataStore.getOneQuranFile
  if (verses?.length) analyzedVerses.value = ANALYSES[analysisType.value](verses)
}
watch(analysisType, () => {
  page.value = 1
  analyze()
})

onMounted(async () => {
  await dataStore.getQuranData()
  analyze()
  await nextTick()
  page.value = wantedPage
})
</script>

<style scoped>
.duality :deep(tbody tr) {
  cursor: pointer;
}
</style>
