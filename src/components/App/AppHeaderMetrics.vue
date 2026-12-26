<template>
  <template v-for="(item, index) in metrics" :key="index">
    <span class="metric">
      <span class="count-key-item">{{ item.value }}</span>
      {{ unit(item.label, item.value) }}
    </span>
  </template>
</template>

<script setup>
import { unit } from "@/i18n"

defineProps({
  metrics: {
    type: Array,
    required: true,
  },
})
</script>

<style scoped>
.metric {
  display: inline-block;
  margin-inline-start: 20px;
}
</style>
