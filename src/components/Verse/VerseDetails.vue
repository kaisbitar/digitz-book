<template>
  <div class="verse-details-container">
    <div class="d-flex align-center justify-space-between mb-2">
      <div class="d-flex align-center">
        <span class="text-h6">
          {{ targetVerse.suraName }} - {{ t('آية') }} {{ targetVerse.verseIndex }}
        </span>
        <v-btn icon size="small" variant="text" @click="goPreviousVerse">
          <v-icon>mdi-chevron-up</v-icon>
        </v-btn>
        <v-btn icon size="small" variant="text" @click="goNextVerse">
          <v-icon>mdi-chevron-down</v-icon>
        </v-btn>
        <v-chip
          v-if="inputText"
          class="ms-2"
          color="primary"
          variant="tonal"
        >
          {{ inputText }}
        </v-chip>
      </div>
      <v-btn icon size="small" variant="text" @click="goBack">
        <v-icon>mdi-close</v-icon>
      </v-btn>
    </div>
    <v-divider class="mb-3" />

    <v-card variant="outlined" class="pa-4 selected-verse">
      <VerseDetailsWords
        :verse="verseText"
        :inputText="inputText"
        :currentWord="currentWord"
        @update:currentWord="openMeaning"
      />
      <div class="text-caption text-medium-emphasis mt-3">
        {{ t('مصحف') }} {{ mushafNumber }} · {{ wordCount }} {{ t('كلمة') }} · {{ letterCount }} {{ t('حرف') }}
      </div>
    </v-card>

    <div class="d-flex justify-center mt-4">
      <AppTabs
        :tabs="tabs"
        :activeTab="activeTab"
        @update:activeTab="activeTab = $event"
      />
    </div>
    <v-window v-model="activeTab" :touch="false">
      <v-window-item value="letters">
        <Chart
          :series="[{ data: letterSeries }]"
          :options="chartOptions"
          height="280"
        />
      </v-window-item>
      <v-window-item value="more" />
    </v-window>

    <WordSummaryMenu
      v-model="isMeaningOpen"
      :word="currentWord"
      :target="wordElement"
    />
  </div>
</template>

<script setup>
import { t } from "@/i18n"
import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { useCounting } from "@/mixins/counting"
import WordSummaryMenu from "@/components/Word/WordSummaryMenu.vue"
import getChartOptions from "@/assets/frequecyOptions"

const emit = defineEmits(["go-back"])
const store = useStore()
const dataStore = useDataStore()
const { countVerseWords, countVerseLetters } = useCounting()

const props = defineProps({
  inputText: String,
})

const activeTab = ref("letters")
const tabs = [
  {
    title: t("حروف"),
    name: "letters",
    icon: "mdi-chart-line",
    activeIcon: "mdi-chart-areaspline",
  },
  {
    title: "",
    name: "more",
    icon: "mdi-circle-outline",
    activeIcon: "mdi-circle",
  },
]
const currentWord = ref("")
const wordElement = ref(null)
const isMeaningOpen = ref(false)
const targetVerse = computed(() => store.target)
const oneQuranFile = computed(() => dataStore.getOneQuranFile)
const verseText = computed(() => targetVerse.value?.verseText || "")
const mushafNumber = computed(() => targetVerse.value?.verseNumberToQuran)
const wordCount = computed(() => countVerseWords(verseText.value))
const letterCount = computed(() => countVerseLetters(verseText.value))
const verseWords = computed(() =>
  verseText.value.split(" ").filter(Boolean),
)
const letterSeries = computed(() =>
  [...verseWords.value].reverse().map((word) => countVerseLetters(word)),
)
const chartOptions = computed(() => {
  const options = getChartOptions(verseWords.value.length)
  const words = [...verseWords.value].reverse()
  options.dataLabels.formatter = (_value, opts) =>
    words[opts.dataPointIndex] || ""
  options.xaxis.categories = words
  options.xaxis.title.text = ""
  options.xaxis.labels.show = false
  return options
})

const goToOffset = (offset) => {
  const current = parseInt(targetVerse.value.verseNumberToQuran)
  const verse = oneQuranFile.value.find(
    (item) => item.verseNumberToQuran === current + offset,
  )
  if (!verse) return
  store.setTarget({ ...verse, tarteel: props.inputText })
}

const goNextVerse = () => goToOffset(1)
const goPreviousVerse = () => goToOffset(-1)

const goBack = () => {
  emit("go-back")
}

const openMeaning = (word, element) => {
  if (currentWord.value === word && isMeaningOpen.value) {
    isMeaningOpen.value = false
    return
  }
  currentWord.value = word
  wordElement.value = element
  // After this click: the menu treats a click on its target as outside.
  setTimeout(() => (isMeaningOpen.value = true))
}

watch(verseText, () => {
  currentWord.value = ""
  isMeaningOpen.value = false
})
</script>

<style lang="scss">
.verse-details-container {
  overflow: auto;
  height: calc(95vh - 100px);
}

</style>
