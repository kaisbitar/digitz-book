<template>
  <div>
    <div class="text-caption text-medium-emphasis mb-2">
      {{ t('كل سطر خيطٌ في السورة، من أولها يمينًا إلى آخرها يسارًا.') }}
    </div>
    <template v-for="section in sections" :key="section.type">
      <div class="text-subtitle-2 mt-2">{{ section.title }}</div>
      <div v-if="!section.rows.length" class="text-caption">{{ section.empty }}</div>
      <div v-for="row in section.rows" :key="row.key" class="thread-row d-flex align-center ga-2">
        <button
          type="button"
          class="thread-name text-caption"
          :class="{ 'thread-on': isOn(section.type, row.key) }"
          :aria-pressed="isOn(section.type, row.key)"
          @click="emit('follow', { type: section.type, key: row.key })"
        >
          {{ row.name }}
        </button>
        <div class="strip flex-grow-1">
          <button
            v-for="part in row.parts"
            :key="part.from"
            type="button"
            tabindex="-1"
            class="segment"
            :style="segmentStyle(part)"
            :aria-label="t('{name}، الآيات {range}', { name: row.name, range: part.range })"
            :title="`${part.range} · ${part.title}`"
            @click="emit('go-to-verse', part.from)"
          />
        </div>
      </div>
    </template>
    <div class="text-caption text-medium-emphasis mt-3">
      {{ t('الأسماء والنداءات اقتراح أولي من ألفاظ الآيات، لم يُراجع بعد. ولا يظهر هنا إلا النداء الصريح.') }}
    </div>
  </div>
</template>

<script setup>
import { t } from "@/i18n"
import { computed } from "vue"
import { THREADS } from "@/assets/contextMentions"

const props = defineProps({
  passages: { type: Array, required: true },
  thread: { type: Object, default: null },
})
const emit = defineEmits(["follow", "go-to-verse"])

const SECTIONS = [
  { type: "prophet", title: t("الأنبياء المذكورون"), empty: t("لا يُذكر في هذه السورة نبيّ.") },
  { type: "to", title: t("من يُنادى"), empty: t("لا نداء صريحًا في هذه السورة.") },
]

const verses = computed(() => props.passages[props.passages.length - 1]?.to || 1)

// Rows in the order each first appears, so the sura's movement can be read.
const rowsOf = (type) => {
  const { names } = THREADS[type]
  const rows = new Map()
  for (const { mentions, title } of props.passages) {
    for (const mention of mentions) {
      if (mention.type !== type) continue
      const { key } = mention
      if (!rows.has(key)) rows.set(key, { key, name: t(names[key]), parts: [] })
      for (const [from, to] of mention.parts) {
        const range = from === to ? `${from}` : `\u2066${from}-${to}\u2069`
        rows.get(key).parts.push({ from, to, range, title })
      }
    }
  }
  return [...rows.values()]
}
const sections = computed(() =>
  SECTIONS.map((section) => ({ ...section, rows: rowsOf(section.type) })),
)

const isOn = (type, key) =>
  props.thread?.type === type && props.thread.key === key

const segmentStyle = ({ from, to }) => ({
  right: `${((from - 1) / verses.value) * 100}%`,
  width: `${((to - from + 1) / verses.value) * 100}%`,
})
</script>

<style scoped>
.thread-row {
  min-height: 26px;
}

.thread-name {
  flex: 0 0 104px;
  text-align: start;
  line-height: 1.3;
  padding: 3px 4px;
  border-radius: 4px;
}

.thread-name:hover,
.thread-name:focus-visible {
  background: rgb(var(--v-theme-active-row));
}

.thread-on {
  color: rgb(var(--v-theme-primary));
  font-weight: 700;
}

.strip {
  position: relative;
  height: 14px;
  border-radius: 3px;
  background: rgba(var(--v-theme-on-surface), 0.08);
}

.segment {
  position: absolute;
  top: 0;
  bottom: 0;
  min-width: 3px;
  border-radius: 2px;
  background: rgb(var(--v-theme-primary));
}
</style>
