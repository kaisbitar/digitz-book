<!-- Open questions that the verses of a gate raise. A question shows its verses. -->
<template>
  <section class="mt-3">
    <h2 class="text-subtitle-2">{{ t("أسئلة مفتوحة") }}</h2>
    <button
      v-for="(ask, at) in asks"
      :key="at"
      type="button"
      class="ask"
      :class="{ picked: String(at + 1) === picked }"
      :aria-pressed="String(at + 1) === picked"
      dir="rtl"
      lang="ar"
      @click="emit('pick', String(at + 1) === picked ? '' : String(at + 1))"
    >
      {{ ask.text }}
      <span class="text-caption text-medium-emphasis d-block">{{ ask.refs.split(" ").join(" · ") }}</span>
    </button>
  </section>
</template>

<script setup>
import { t } from "@/i18n"

defineProps({
  // [{ text, refs }]
  asks: { type: Array, required: true },
  picked: { type: String, default: "" },
})
const emit = defineEmits(["pick"])
</script>

<style scoped>
.ask {
  display: block;
  width: 100%;
  padding: 8px 10px;
  border-radius: 8px;
  text-align: start;
  font-size: 0.95rem;
  line-height: 1.8;
}
.ask:hover,
.ask:focus-visible {
  background: rgba(var(--v-theme-on-surface), 0.05);
}
.ask.picked {
  background: rgba(var(--v-theme-primary), 0.12);
}
</style>
