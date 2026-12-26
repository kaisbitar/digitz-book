<template>
  <div class="d-flex align-center flex-wrap ga-2">
    <div>
      <h1 class="header-title d-inline-block">
        <span v-if="isRoot" class="text-body-1 text-medium-emphasis me-2">{{ t("الجذر") }}</span>
        <span class="text-h4" dir="rtl">{{ headerTitle }}</span>
      </h1>
      <AppHeaderMetrics :metrics="formattedCounts" />
      <!-- A new search is read out. -->
      <span class="d-sr-only" role="status">{{ (selectedTarteel.inputText || "").trim() }}: {{ counted(tarteelStore.getSelectedRatl?.verses.length || 0, "verse") }}</span>
    </div>
    <v-spacer />
    <slot />
  </div>
</template>

<script setup>
import { useStore } from "@/stores/appStore"
import { isEnglish, t } from "@/i18n"
import { counted } from "@/utils/counted"
import { useTarteelStore } from "@/stores/TarteelStore"
import { useCounting } from "@/mixins/counting"
import { kindOf } from "@/utils/roots"

const store = useStore()
const tarteelStore = useTarteelStore()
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

// The numbers belong to the whole root: the heading says so. What is no root, a name or a
// particle, is shown as it was searched.
const root = computed(() => (props.selectedTarteel.wordRoot || "").trim())
const isRoot = computed(() => !isPhrase.value && !!root.value && !kindOf(root.value))
const headerTitle = computed(() => (isRoot.value ? root.value : (props.selectedTarteel.inputText || "").trim()))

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
    { value: totalVerses.value, label: isEnglish ? (totalVerses.value === 1 ? "verse" : "verses") : "آية" },
    { value: totalSuras.value, label: isEnglish ? (totalSuras.value === 1 ? "sura" : "suras") : "سورة" },
  ]
  if (!store.getShowNumbers) return counts
  return [
    ...(isPhrase.value ? [] : [{ value: derivedCount.value, label: t("مشتق") }]),
    ...counts,
    { value: totalCount.value, label: t("مرة") },
    // The value is that of the typed word.
    { value: numeralValue.value, label: t("مرقوم «{word}»", { word: (props.selectedTarteel.inputText || "").trim() }) },
  ]
})
</script>
