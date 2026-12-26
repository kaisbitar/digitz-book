<template>
  <tr
    class="tableItem"
    :class="{ [activeItemClass]: isTargetedRow }"
    @click="$emit('rowClicked', item)"
  >
    <td v-if="headerKeys.includes('index')">{{ index + 1 }}</td>
    <template v-for="key in headerKeys.filter((name) => name !== 'index')" :key="key">
      <td v-if="key === 'verseText'" dir="rtl" lang="ar" v-html="mark ? mark(item[key]) : item[key]" />
      <!-- The number leads to the verse for the keyboard; the click goes on to the row. -->
      <td v-else-if="key === 'verseIndex'">
        <button type="button" :aria-label="t('الآية {n}', { n: item[key] })">{{ item[key] }}</button>
      </td>
      <td v-else>{{ item[key] }}</td>
    </template>
  </tr>
</template>

<script setup lang="ts">
import { computed } from "vue"
import { t } from "@/i18n"

const props = defineProps<{
  item: any
  index: number
  mark?: (text: string) => string
  activeItemKey?: string | number
  activeItemClass: string
  headerKeys: string[]
}>()
defineEmits(["rowClicked"])

const isTargetedRow = computed(
  () => props.activeItemKey !== undefined && props.activeItemKey === String(props.item.verseNumberToQuran),
)
</script>
