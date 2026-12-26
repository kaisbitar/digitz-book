<template>
  <tr
    class="tableItem"
    :class="{ [activeItemClass]: isTargetedRow, 'dim-row': dimmed, 'no-border': hideBorder }"
    @click="$emit('rowClicked', item)"
  >
    <td v-if="headerKeys.includes('index')">{{ computedIndex }}</td>
    <template v-for="key in headerKeys" :key="key">
      <td
        v-if="String(key) !== 'index'"
        :class="{ 'font-weight-bold': isIndexItem && key === 'suraName' }"
        :dir="key === 'verseText' ? 'rtl' : undefined"
        v-html="highlight(item[key], search)"
      ></td>
    </template>
  </tr>
</template>

<script setup lang="ts">
import { computed } from "vue"
import { useInputFiltering } from "@/mixins/inputFiltering"

const { highlight } = useInputFiltering()

const props = withDefaults(
  defineProps<{
    item: any
    index: number
    search?: string
    activeItemKey?: string | number
    activeItemClass: string
    headerKeys: string[]
    isIndexItem?: boolean
    dimmed?: boolean
    hideBorder?: boolean
  }>(),
  {
    isIndexItem: false, // or whatever default makes sense for your component
    dimmed: false,
    hideBorder: false,
  }
)

const computedIndex = computed(() =>
  // The number of the sura, also when the list is filtered. 0 is the whole Quran.
  props.isIndexItem ? parseInt(props.item.fileName, 10) || 0 : props.index + 1
)

const isTargetedRow = computed(() => {
  let targetKey = "verseNumberToQuran"
  if (props.isIndexItem) {
    targetKey = "fileName"
  }
  if (props.activeItemKey === undefined) {
    return false
  }
  return props.activeItemKey === String(props.item[targetKey])
})
</script>

<style scoped>
.dim-row {
  opacity: 0.35;
}

.no-border td {
  border-bottom: none !important;
}
</style>
