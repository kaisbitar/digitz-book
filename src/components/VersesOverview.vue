<template>
  <Table
    v-if="!isMobileView"
    class="verses-overview mt-1"
    activeItemClass="active-verse-table"
    :tableHeight="'calc(var(--content-height) - 8px)'"
    :tableData="paginatedItems"
    :tableHeaders="versesHeaders"
    :tableInputText="versesInputText"
    :activeItemKey="String(targetedVerseIndex)"
    @rowClicked="handleVerseSelected"
    @scroll="handleInfiniteScroll"
  />
  <TableMobile
    v-else
    class="verses-overview"
    :data="paginatedItems"
    :tableInputText="versesInputText"
    :activeItemKey="String(targetedVerseIndex)"
    @rowClicked="handleVerseSelected"
    @scroll="handleInfiniteScroll"
  />
</template>

<script setup>
import { t } from "@/i18n"
import { ref, computed, onMounted } from "vue"
import { useStore } from "@/stores/appStore"
import { useWindow } from "@/mixins/window"
import { useIndexedPagination } from "@/hooks/useIndexedPagination"

const { scrollToActiveItem } = useWindow()

const store = useStore()

const props = defineProps(["verses", "versesInputText"])
const emit = defineEmits(["verseSelected"])

const isMobileView = computed(() => store.getVersesMobileView)

const targetedVerseIndex = computed(() => store.getTarget?.verseNumberToQuran)

const { paginatedItems, handleInfiniteScroll, isLoading } =
  useIndexedPagination(
    computed(() => props.verses || []),
    targetedVerseIndex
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

watch(isMobileView, tablesScroll)

watch(targetedVerseIndex, () => {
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
  { title: t("آية"), key: "verseText", width: "100%", minWidth: "240px" },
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
