<template>
  <Table
    v-if="!isMobileView"
    class="verses-overview mt-1"
    activeItemClass="active-verse-table"
    :tableHeight="'calc(var(--content-height) - 8px)'"
    :tableData="paginatedItems"
    :tableHeaders="versesHeaders"
    :mark="mark"
    :activeItemKey="String(targetedVerseIndex)"
    @rowClicked="handleVerseSelected"
    @scroll="handleInfiniteScroll"
    @sort="sortedBy = $event"
  />
  <TableMobile
    v-else
    class="verses-overview"
    :data="paginatedItems"
    :mark="mark"
    :activeItemKey="String(targetedVerseIndex)"
    @rowClicked="handleVerseSelected"
    @scroll="handleInfiniteScroll"
  />
</template>

<script setup>
import { isEnglish, t } from "@/i18n"
import { ref, computed, onMounted } from "vue"
import { useStore } from "@/stores/appStore"
import { useWindow } from "@/mixins/window"
import { matcherOf } from "@/utils/arabicUtils"
import { useIndexedPagination } from "@/hooks/useIndexedPagination"

const { scrollToActiveItem } = useWindow()

const store = useStore()

const props = defineProps(["verses", "versesInputText"])
const emit = defineEmits(["verseSelected"])

const isMobileView = computed(() => store.getVersesMobileView)

const targetedVerseIndex = computed(() => store.getTarget?.verseNumberToQuran)

// With a word only its verses, out of all of them, not only of those loaded so far.
const matcher = computed(() => (props.versesInputText ? matcherOf(props.versesInputText, props.verses) : null))
const mark = computed(() => matcher.value?.mark)
const matching = computed(() =>
  matcher.value ? props.verses.filter(({ verseText }) => matcher.value.test(verseText)) : props.verses || [],
)
// Sorted before a part of them is loaded: the longest verse of all, not of the first twenty.
const sortedBy = ref([])
const wanted = computed(() => {
  const [by] = isMobileView.value ? [] : sortedBy.value
  if (!by) return matching.value
  const sign = by.order === "desc" ? -1 : 1
  const order = (a, b) => (isNaN(a) || isNaN(b) ? String(a).localeCompare(String(b), "ar") : a - b)
  return [...matching.value].sort((a, b) => sign * order(a[by.key], b[by.key]))
})
const { paginatedItems, handleInfiniteScroll, showUntil } = useIndexedPagination(
  wanted,
  // A sorted list is read from its top, not from the chosen verse.
  computed(() => (sortedBy.value.length && !isMobileView.value ? null : targetedVerseIndex.value)),
)

const handleVerseSelected = (item) => {
  if (!item) return
  emit("verseSelected", item)
}

const versesContainer = computed(() =>
  isMobileView.value ? ".verses-overview" : ".verses-overview .v-table__wrapper"
)
const tablesScroll = async () => {
  await nextTick()
  scrollToActiveItem(".active-verse-table", versesContainer.value)
}

defineExpose({ tablesScroll })

// More or fewer lines above the chosen verse: it stays in sight.
watch([isMobileView, () => store.getShowNumbers], tablesScroll)

watch(targetedVerseIndex, (number) => {
  const at = wanted.value.findIndex(({ verseNumberToQuran }) => verseNumberToQuran == number)
  if (at >= 0) showUntil(at)
  tablesScroll()
  handleInfiniteScroll()
})

onMounted(async () => {
  await nextTick()
  tablesScroll()
  handleInfiniteScroll()
})
// In one sura the sura name and a second counter would repeat on every line.
const isWholeQuran = computed(() => store.isWholeQuran)
const versesHeaders = computed(() => [
  ...(isWholeQuran.value
    ? [
        { title: "#", key: "index" },
        { title: t("السورة"), key: "suraName" },
      ]
    : []),
  { title: t("رقم"), key: "verseIndex" },
  { title: t("آية"), key: "verseText", align: isEnglish ? "end" : "start", width: "100%", minWidth: "240px" },
  ...(store.getShowNumbers
    ? [
        { title: t("كلمات"), key: "numberOfWords" },
        { title: t("حروف"), key: "numberOfLetters" },
        { title: t("مصحف"), key: "verseNumberToQuran" },
        { title: t("مرقوم"), key: "verseValue" },
      ]
    : []),
])
</script>

<style scoped></style>
