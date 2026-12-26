<!-- The verses of a sura as cards. -->
<template>
  <div class="sura-board-overflow bg-surface">
    <VerseCardItem
      v-for="(item, index) in data"
      :key="item.verseNumberToQuran"
      :item="item"
      :index="index"
      :mark="mark"
      :class="{ 'active-verse-table': activeItemKey === item.verseNumberToQuran }"
      @click="emit('rowClicked', item)"
    />
    <p v-if="!data.length" class="pa-4 text-center text-medium-emphasis">{{ t("لا آية فيها هذه الكلمة.") }}</p>
    <div v-else class="mt-3 mb-3 text-center">{{ t('صدق الله العظيم') }}</div>
  </div>
</template>

<script setup lang="ts">
import { t } from "@/i18n"

defineProps<{
  data: any[]
  mark?: (text: string) => string
  activeItemKey?: string
}>()
const emit = defineEmits<{ (e: "rowClicked", item: any): void }>()
</script>
