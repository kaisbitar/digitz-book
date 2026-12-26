<!-- The verses of a sura as a table. -->
<template>
  <v-data-table
    ref="tableRef"
    :headers="tableHeaders"
    :header-props="{ tabindex: 0, onKeydown: (event: KeyboardEvent) => onHeaderKey(event) }"
    :items="tableData"
    :loading-text="t('تنزيل الكتاب..')"
    :no-data-text="t('لا آية فيها هذه الكلمة.')"
    :fixed-header="true"
    :height="tableHeight"
    items-per-page="-1"
    hide-default-footer
    @update:sort-by="$emit('sort', $event)"
  >
    <template v-slot:item="{ item, index }">
      <TableRow
        :item="item"
        :index="index"
        :mark="mark"
        :activeItemKey="activeItemKey"
        :activeItemClass="activeItemClass"
        :headerKeys="tableHeaders.map((header) => header.key)"
        @rowClicked="$emit('rowClicked', item)"
      />
    </template>
  </v-data-table>
</template>

<script setup lang="ts">
import { t } from "@/i18n"
import { ref, onMounted } from "vue"

interface TableItem {
  [key: string]: any
  verseNumberToQuran?: string | number
}
defineProps<{
  tableData: TableItem[]
  tableHeaders: any[]
  // Marks the searched word in the text of a verse.
  mark?: (text: string) => string
  activeItemKey: string | number
  activeItemClass: string
  tableHeight?: string
}>()

const tableRef = ref(null)

const emit = defineEmits<{
  (e: "rowClicked", item: TableItem): void
  (e: "scroll", event: Event): void
  // [{ key, order }]: only a part of the verses is in the table, the owner sorts them all.
  (e: "sort", by: { key: string; order: string }[]): void
}>()

const onHeaderKey = (event: KeyboardEvent) => {
  if (event.key !== "Enter") return
  // For the header alone: on the page Enter opens the chosen verse.
  event.stopPropagation()
  ;(event.currentTarget as HTMLElement).click()
}

onMounted(() => {
  tableRef.value.$el
    .querySelector(".v-table__wrapper")
    ?.addEventListener("scroll", (event: Event) => emit("scroll", event), { passive: true })
})
</script>

<style>
.tableItem td {
  padding-bottom: 10px !important;
  padding-top: 10px !important;
}
</style>
