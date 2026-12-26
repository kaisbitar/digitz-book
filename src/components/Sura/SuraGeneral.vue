<!-- السياق العام: the one line that ties the verses of a sura together, and where it shows. -->
<template>
  <div v-if="general" dir="rtl" lang="ar">
    <h3 class="text-h6 font-weight-bold mb-1">{{ general.title }}</h3>
    <p class="mb-3">{{ general.about }}</p>

    <button v-for="end in ends" :key="end.name" type="button" class="place" @click="emit('go-to-verse', end.from)">
      <span class="name">{{ end.name }} <bdi class="range">{{ end.range }}</bdi></span>
      {{ end.says }}
    </button>

    <template v-if="roots.length">
      <h4 class="heading">{{ t("جذور تعود فيها") }}</h4>
      <div class="d-flex flex-wrap ga-2">
        <v-chip v-for="{ root, count } in roots" :key="root" size="small" variant="tonal" color="primary" :to="{ name: 'tarteel', query: { view: 'list', q: root, form: '*' } }">
          {{ root }}<span class="ms-2 text-medium-emphasis">{{ count }}</span>
        </v-chip>
      </div>
    </template>

    <template v-if="general.parts?.length">
      <h4 class="heading">{{ t("كيف يجري فيها") }}</h4>
      <button v-for="[from, to, says] in general.parts" :key="from" type="button" class="place" @click="emit('go-to-verse', from)">
        <bdi class="range">{{ rangeOf(from, to) }}</bdi> {{ says }}
      </button>
    </template>
  </div>
  <v-progress-linear v-else indeterminate color="primary" :aria-label="t('السياق العام')" />
</template>

<script setup>
import { computed, shallowRef, watch } from "vue"
import { t } from "@/i18n"
import { loadGeneralContext } from "@/assets/suraContexts"
import { useDataStore } from "@/stores/dataStore"
import { rootFinder } from "@/utils/roots"

const props = defineProps({ sura: { type: Number, required: true } })
const emit = defineEmits(["go-to-verse"])

const general = shallowRef(null)
watch(
  () => props.sura,
  async (sura) => {
    general.value = null
    const found = await loadGeneralContext(sura)
    if (sura === props.sura) general.value = found
  },
  { immediate: true },
)

const rangeOf = (from, to) => (to > from ? `${from}-${to}` : `${from}`)
const ends = computed(() =>
  [[t("في أولها"), general.value.open], [t("في آخرها"), general.value.close]].map(([name, { verses: [from, to], says }]) => ({ name, from, range: rangeOf(from, to), says })),
)

// How often the roots stand in the sura is counted, not claimed.
const dataStore = useDataStore()
const roots = computed(() => {
  const find = rootFinder()
  const counts = new Map(general.value.roots.map((root) => [root, 0]))
  for (const { fileName, verseText } of dataStore.getOneQuranFile) {
    if (parseInt(fileName, 10) !== props.sura) continue
    for (const word of verseText.split(" ")) {
      const root = find(word)
      if (counts.has(root)) counts.set(root, counts.get(root) + 1)
    }
  }
  return [...counts].map(([root, count]) => ({ root, count })).filter(({ count }) => count > 1)
})
</script>

<style scoped>
.heading {
  margin: 16px 0 6px;
  font-size: 0.8rem;
  font-weight: 700;
  color: rgba(var(--v-theme-on-surface), 0.7);
}
.place {
  display: block;
  width: 100%;
  margin-bottom: 6px;
  padding: 8px 10px;
  border-radius: 8px;
  font: inherit;
  font-size: 0.9rem;
  line-height: 1.8;
  text-align: start;
  color: inherit;
  background: rgba(var(--v-theme-on-surface), 0.05);
}
.place:hover,
.place:focus-visible {
  background: rgba(var(--v-theme-primary), 0.14);
}
.name {
  display: block;
  font-weight: 700;
}
.range {
  font-weight: 700;
  color: rgb(var(--v-theme-primary));
}
</style>
