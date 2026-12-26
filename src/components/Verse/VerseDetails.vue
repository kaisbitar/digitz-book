<template>
  <div class="verse-details-container">
    <div class="d-flex align-center ga-2 mb-2">
      <v-btn
        variant="tonal"
        size="small"
        class="flex-shrink-0"
        :aria-label="t('العودة إلى السورة')"
        @click="emit('go-back')"
      >
        <v-icon :icon="isEnglish ? 'mdi-arrow-left' : 'mdi-arrow-right'" />
        <span class="d-none d-sm-inline ms-2">{{ t('العودة إلى السورة') }}</span>
      </v-btn>
      <h2 class="text-h6 text-truncate">
        {{ targetVerse.suraName }} - {{ t('آية') }} {{ targetVerse.verseIndex }}
      </h2>
      <v-chip v-if="inputText" color="primary" variant="tonal">
        {{ inputText }}
      </v-chip>
      <v-spacer />
      <v-btn
        icon="mdi-chevron-up"
        size="small"
        variant="text"
        :aria-label="t('الآية السابقة')"
        :disabled="!verseAt(-1)"
        @click="goToOffset(-1)"
      />
      <v-btn
        icon="mdi-chevron-down"
        size="small"
        variant="text"
        :aria-label="t('الآية التالية')"
        :disabled="!verseAt(1)"
        @click="goToOffset(1)"
      />
    </div>
    <v-divider class="mb-3" />

    <v-card variant="outlined" class="pa-4 selected-verse">
      <!-- Always right to left, also when the interface is in English. -->
      <div dir="rtl">
        <VerseDetailsWords
          :verse="verseText"
          :inputText="inputText"
          :currentWord="currentWord"
          @update:currentWord="openMeaning"
        />
      </div>
      <div class="text-caption text-medium-emphasis mt-3">
        {{ t('مصحف') }} {{ mushafNumber }} · {{ wordCount }} {{ t('كلمة') }} · {{ letterCount }} {{ t('حرف') }}
      </div>
    </v-card>

    <h3 class="text-subtitle-1 mt-4">{{ t('عدد الحروف في كل كلمة') }}</h3>
    <Chart
      :series="[{ data: letterSeries }]"
      :options="chartOptions"
      height="280"
    />

    <WordSummaryMenu
      v-model="isMeaningOpen"
      :word="currentWord"
      :target="wordElement"
    />
  </div>
</template>

<script setup>
import { isEnglish, t } from "@/i18n"
import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { useCounting } from "@/mixins/counting"
import { isControl } from "@/mixins/window"
import WordSummaryMenu from "@/components/Word/WordSummaryMenu.vue"
import getChartOptions from "@/assets/frequecyOptions"

const emit = defineEmits(["go-back"])
const store = useStore()
const dataStore = useDataStore()
const { countVerseWords, countVerseLetters } = useCounting()

const props = defineProps({
  inputText: String,
})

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

const verseAt = (offset) => {
  const number = parseInt(mushafNumber.value) + offset
  return oneQuranFile.value?.find((item) => item.verseNumberToQuran === number)
}
const goToOffset = (offset) => {
  const verse = verseAt(offset)
  if (verse) store.setTarget({ ...verse, tarteel: props.inputText })
}

const onKey = (event) => {
  if (isMeaningOpen.value) return
  if (event.key === "Escape") return emit("go-back")
  if (isControl(event.target)) return
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault()
    goToOffset(event.key === "ArrowUp" ? -1 : 1)
  }
}
onMounted(() => window.addEventListener("keydown", onKey))
onUnmounted(() => window.removeEventListener("keydown", onKey))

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
