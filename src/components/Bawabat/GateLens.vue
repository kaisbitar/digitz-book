<!-- One way of looking at the verses of a gate: lines with how many verses each has.
     A line that is chosen shows only its verses. -->
<template>
  <div>
    <button
      v-for="row in shown"
      :key="row.key"
      type="button"
      class="row"
      :class="{ picked: row.key === picked, brief }"
      :aria-pressed="row.key === picked"
      @click="emit('pick', row.key === picked ? '' : row.key)"
    >
      <span class="line">
        <v-icon v-if="row.color" icon="mdi-circle" size="10" :color="row.color" class="me-2 flex-shrink-0" />
        <span class="title" :class="{ quran: row.isQuran }" :lang="row.isArabic ? 'ar' : undefined">{{ row.title }}</span>
        <span class="count">{{ row.count }}</span>
      </span>
      <span class="bar" aria-hidden="true"><span :style="{ width: `${(100 * row.count) / total}%` }" /></span>
      <span v-if="row.note && (!brief || row.key === picked)" class="note" :lang="row.isArabic ? 'ar' : undefined">{{ row.note }}</span>
    </button>
    <v-btn v-if="rows.length > shown.length" variant="text" size="small" @click="isLong = true">
      {{ t("عرض الباقي ({n})", { n: rows.length - shown.length }) }}
    </v-btn>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue"
import { t } from "@/i18n"

const props = defineProps({
  // [{ key, title, count, note, color, isQuran, isArabic }]
  rows: { type: Array, required: true },
  picked: { type: String, default: "" },
  // How many verses the gate has: a full bar.
  total: { type: Number, required: true },
  most: { type: Number, default: 12 },
  // On a phone a note opens with its line.
  brief: { type: Boolean, default: false },
})
const emit = defineEmits(["pick"])

const isLong = ref(false)
watch(
  () => props.rows,
  () => (isLong.value = false),
)
// The chosen line is never among the hidden ones.
const shown = computed(() =>
  isLong.value || props.rows.length <= props.most + 2
    ? props.rows
    : props.rows.filter(({ key }, at) => at < props.most || key === props.picked),
)
</script>

<style scoped>
.row {
  display: block;
  width: 100%;
  padding: 8px 10px;
  border-radius: 8px;
  text-align: start;
}
.row:hover,
.row:focus-visible {
  background: rgba(var(--v-theme-on-surface), 0.05);
}
.row.picked {
  background: rgba(var(--v-theme-primary), 0.12);
}
.line {
  display: flex;
  align-items: baseline;
}
.title {
  font-weight: 700;
}
.title.quran {
  font-size: 1.15rem;
  font-weight: 400;
}
.count {
  margin-inline-start: auto;
  padding-inline-start: 12px;
  opacity: 0.7;
  font-size: 0.85rem;
}
.bar {
  display: block;
  height: 3px;
  margin-block: 5px 4px;
  border-radius: 2px;
  background: rgba(var(--v-theme-on-surface), 0.08);
}
.bar > span {
  display: block;
  height: 100%;
  min-width: 3px;
  border-radius: 2px;
  background: rgb(var(--v-theme-primary));
}
.note {
  display: block;
  font-size: 0.85rem;
  line-height: 1.7;
  opacity: 0.8;
}
[lang="ar"] {
  direction: rtl;
  unicode-bidi: isolate;
}
</style>
