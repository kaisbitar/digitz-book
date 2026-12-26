<!-- The path of the gates through one sura, in reading order. -->
<template>
  <section class="sura-gates pa-3">
    <h1 class="text-h5">{{ t("بوابات سورة") }} <bdi>{{ name }}</bdi></h1>
    <p class="text-body-2 text-medium-emphasis mb-3">
      {{ t("بترتيب القراءة: ما البوابة التي تنتقل إليها السورة، ومتى تعود؟") }}
    </p>
    <div class="d-flex flex-wrap ga-1 mb-3">
      <v-chip
        v-for="item in counts"
        :key="item.gate.key"
        size="small"
        :variant="item.gate.key === followed ? 'flat' : 'tonal'"
        :color="item.gate.key === followed ? 'primary' : undefined"
        :aria-pressed="item.gate.key === followed"
        @click="followed = item.gate.key === followed ? '' : item.gate.key"
      >
        <bdi>{{ item.gate.label }} ({{ item.count }})</bdi>
      </v-chip>
    </div>
    <p v-if="content" class="text-caption text-medium-emphasis mb-2">{{ t("قراءة أولى كتبها مساعدٌ ذكيّ من نص الآيات وحده، ولم تُراجع بعد.") }}</p>
    <ol class="path">
      <li v-for="step in path" :key="step.verse" class="step py-3" :class="{ dim: followed && step.gate.key !== followed }">
        <v-btn
          size="small"
          variant="tonal"
          class="number"
          :aria-label="t('الآية {n}', { n: step.verse })"
          :to="{ name: 'sura', params: { suraNumber: sura, verseIndex: step.verse }, query: { detail: 'true' } }"
        >
          {{ step.verse }}
        </v-btn>
        <div>
          <div class="d-flex align-baseline flex-wrap ga-3">
            <router-link :to="{ name: 'bawabat', query: { gate: step.gate.key } }" class="gate"><bdi>{{ step.gate.label }}</bdi></router-link>
            <span v-if="step.passage" class="text-caption text-medium-emphasis" dir="rtl" lang="ar">
              <v-icon icon="mdi-circle" size="8" :color="step.passage.color" /> {{ step.passage.title }}
            </span>
          </div>
          <p v-if="step.about" class="text-body-2 mb-0" dir="rtl" lang="ar">{{ step.about }}</p>
        </div>
      </li>
    </ol>
  </section>
</template>

<script setup>
import { computed, ref, watch } from "vue"
import { useReturn } from "@/hooks/useWayBack"
import { t } from "@/i18n"
import { pathOf } from "@/utils/gates"

const props = defineProps({
  sura: { type: Number, required: true },
  name: { type: String, default: "" },
  content: { type: Object, default: null },
  passageAt: { type: Function, required: true },
})

const followed = ref("")
watch(
  () => props.sura,
  () => (followed.value = ""),
)
useReturn("sura-gates", { page: "bawabat", state: { followed } })
const path = computed(() =>
  pathOf(props.sura).map((step) => ({
    ...step,
    passage: props.passageAt(props.sura, step.verse),
    about: props.content?.verses[`${props.sura}:${step.verse}`]?.about,
  })),
)
const counts = computed(() => {
  const found = new Map()
  for (const { gate } of path.value) found.set(gate, (found.get(gate) || 0) + 1)
  return [...found].map(([gate, count]) => ({ gate, count })).sort((a, b) => b.count - a.count)
})
</script>

<style scoped>
.sura-gates {
  max-width: 860px;
}
.path {
  padding: 0;
  list-style: none;
}
.step {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.1);
}
.number {
  min-width: 48px;
}
.gate {
  font-size: 1.2rem;
  color: rgb(var(--v-theme-primary));
}
.dim {
  opacity: 0.35;
}
</style>
