<template>
  <v-data-table
    ref="tableRef"
    :headers="tableHeaders"
    :items="filteredTableData"
    :loading-text="t('تنزيل الكتاب..')"
    :fixed-header="true"
    :height="tableHeight"
    items-per-page="-1"
    hide-default-footer
  >
    <template v-slot:item="{ item, index }">
      <TableRow
        :item="item"
        :index="index"
        :isIndexItem="isIndexItem"
        :search="search"
        :activeItemKey="activeItemKey"
        :activeItemClass="activeItemClass"
        :dimmed="isDimmed(item)"
        :hideBorder="hideBorder(item)"
        :headerKeys="tableHeaders.map((header) => header.key)"
        @rowClicked="$emit('rowClicked', item)"
      />
    </template>
  </v-data-table>
</template>

<script setup lang="ts">
import { t } from "@/i18n"
import { ref, watch, onMounted, nextTick, onUnmounted, computed } from "vue"
import { useInputFiltering } from "@/mixins/inputFiltering"
import { createArabicPattern } from "@/utils/arabicUtils"
import { holds, placeOf } from "@/utils/looseText"
import { nearWords } from "@/utils/nearWords"

interface TableItem {
  [key: string]: any
  verseNumberToQuran?: string | number
  isIndexItem?: boolean
}
const props = defineProps<{
  tableData: TableItem[]
  tableHeaders: any[]
  tableInputText?: string
  activeItemKey: string | number
  activeItemClass: string
  isIndexItem?: boolean
  tableHeight?: string
  dimFileNames?: Set<string> | null
}>()

const tableRef = ref(null)

const { search } = useInputFiltering()

const emit = defineEmits<{
  (e: "rowClicked", item: TableItem): void
  (e: "scroll", event: Event): void
}>()

const handleScroll = (event: Event) => {
  emit("scroll", event)
}

const isDimmed = (item: TableItem) => {
  const names = props.dimFileNames
  if (!names) return false
  if (item.fileName === "000المصحف") return names.size === 0
  return !names.has(item.fileName)
}

const hideBorder = (item: TableItem) => {
  if (!props.dimFileNames) return false
  return !isDimmed(item)
}

const filteredTableData = computed(() => {
  if (!search.value || !search.value.trim()) {
    return props.tableData
  }

  // The list of suras: by number, or by name in any spelling.
  if (props.isIndexItem) {
    const typed = search.value.trim()
    if (/^[\d٠-٩]+$/.test(typed)) {
      const number = placeOf(`سورة ${typed}`, props.tableData)?.sura
      return props.tableData.filter((item) => Number(item.suraNumber) === number)
    }
    const isWanted = holds(typed.replace(/^سور[ةه]\s+/, ""))
    const found = props.tableData.filter((item) => isWanted(item.suraName))
    if (found.length) return found
    const names = nearWords(typed, props.tableData.map((item) => [item.suraName, 1])).words
    return names.map((name) => props.tableData.find((item) => item.suraName === name))
  }

  const pattern = createArabicPattern(search.value)
  return props.tableData.filter((item) => {
    // Search in all text fields of the item
    return Object.values(item).some((value) => {
      if (value === null || value === undefined) return false
      return pattern.test(String(value))
    })
  })
})

watch(
  () => props.tableInputText,
  (newValue) => {
    search.value = newValue || ""
  },
  { immediate: true }
)

onMounted(async () => {
  search.value = props.tableInputText

  const scrollContainer = tableRef.value.$el.querySelector(".v-table__wrapper")
  if (scrollContainer) {
    scrollContainer.addEventListener("scroll", handleScroll)
  }
})
</script>

<style>
.tableItem td {
  padding-bottom: 10px !important;
  padding-top: 10px !important;
}
</style>
