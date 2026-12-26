<template>
  <div class="d-flex align-center flex-wrap ga-2">
    <div>
      <h1 class="header-title text-h4 ml-4 d-inline-block">{{ headerTitle }}</h1>
      <AppHeaderMetrics :metrics="formattedCounts" />
    </div>
    <v-spacer />
    <slot />
  </div>
</template>

<script setup>
import { useStore } from "@/stores/appStore"
import { isEnglish, t } from "@/i18n"
import { useCounting } from "@/mixins/counting"

const store = useStore()
const { calculateValue } = useCounting()

const props = defineProps({
  selectedTarteel: {
    type: Object,
    required: true,
  },
})

const isPhrase = computed(() =>
  (props.selectedTarteel.inputText || "").trim().includes(" "),
)

const headerTitle = computed(() => {
  const searched = (props.selectedTarteel.inputText || "").trim()
  if (isPhrase.value) return searched
  const root = (props.selectedTarteel.wordRoot || "").trim()
  // Open at its end, as a root is: not after a letter that ends a word.
  const word = root || searched
  return /[ةىء]$/.test(word) ? word : `${word}ـ`
})

const results = computed(() => props.selectedTarteel.results || [])

const rootResults = computed(() => {
  // Similar phrases are listed beside it, but they are not this phrase.
  if (isPhrase.value) return results.value.filter((item) => item.group === "exact")
  return results.value.filter((item) => item.group !== "other")
})

const derivedCount = computed(() => rootResults.value.length)

// One verse can hold several forms of the word: count it once.
const totalVerses = computed(
  () =>
    new Set(
      rootResults.value.flatMap((item) =>
        (item.verses || []).map((verse) => verse.verseNumberToQuran),
      ),
    ).size,
)

const totalCount = computed(() =>
  rootResults.value.reduce((sum, item) => sum + (item.count || 0), 0),
)

const totalSuras = computed(() => {
  const suras = new Set(
    rootResults.value.flatMap((item) => item.suras || []),
  )
  return suras.size
})

const numeralValue = computed(() =>
  calculateValue((props.selectedTarteel.inputText || "").trim()),
)

// Verses and suras say enough for reading; the rest comes with the numbers.
const formattedCounts = computed(() => {
  const counts = [
    { value: totalVerses.value, label: isEnglish ? "Verses" : "آية" },
    { value: totalSuras.value, label: t("سورة") },
  ]
  if (!store.getShowNumbers) return counts
  return [
    ...(isPhrase.value ? [] : [{ value: derivedCount.value, label: t("مشتق") }]),
    ...counts,
    { value: totalCount.value, label: t("مرة") },
    { value: numeralValue.value, label: isEnglish ? "Value" : "مرقوم" },
  ]
})
</script>
