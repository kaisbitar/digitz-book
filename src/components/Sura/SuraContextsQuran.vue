<template>
  <v-dialog
    :model-value="modelValue"
    :fullscreen="xs"
    max-width="640"
    scrollable
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card>
      <v-card-title class="d-flex align-center">
        <span>{{ t('السياقات في القرآن كله') }}</span>
        <v-spacer />
        <v-btn
          icon="mdi-close"
          size="small"
          variant="text"
          :aria-label="t('إغلاق')"
          @click="emit('update:modelValue', false)"
        />
      </v-card-title>

      <v-card-text class="pt-0 flex-grow-0">
        <div class="d-flex flex-wrap ga-2">
          <v-autocomplete
            v-for="field in fields"
            :key="field.type"
            v-model="chosen[field.type]"
            :items="field.items"
            :label="field.label"
            clearable
            density="compact"
            hide-details
            class="filter-field"
          />
        </div>
        <div class="text-caption mt-2" aria-live="polite">
          <template v-if="!isChosen">{{ t('اختر موضوعًا أو نبيًا أو من يُنادى.') }}</template>
          <template v-else-if="loading">{{ t('جارٍ التحميل…') }}</template>
          <template v-else>
            {{ t('{passages} سياقًا في {suras} سورة، {verses} آية', { passages: total.passages, suras: results.length, verses: total.verses }) }}
          </template>
        </div>
        <div v-if="chosen.prophet || chosen.to" class="text-caption text-medium-emphasis">
          {{ t('الأنبياء والنداءات: اقتراح أولي من ألفاظ الآيات، لم يُراجع بعد.') }}
        </div>
      </v-card-text>

      <v-divider />
      <v-card-text class="results">
        <div v-for="sura in results" :key="sura.number" class="mb-3">
          <div class="font-weight-bold mb-1">{{ sura.number }}. {{ sura.name }}</div>
          <button
            v-for="passage in sura.passages"
            :key="passage.from"
            type="button"
            class="passage d-flex align-start ga-3 py-1 w-100"
            @click="goTo(sura.number, passage.goTo)"
          >
            <span class="text-caption text-medium-emphasis range">{{ passage.shownRange }}</span>
            <v-icon icon="mdi-circle" size="10" :color="passage.color" class="mt-1" />
            <span class="text-caption flex-grow-1">
              {{ passage.title }}
              <span class="text-medium-emphasis">· {{ passage.themeName }}</span>
              <span v-if="passage.mentions.length" class="text-medium-emphasis">
                · {{ passage.mentions.map(describe).join(comma) }}
              </span>
            </span>
          </button>
        </div>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { leaveNow } from "@/hooks/useWayBack"
import { comma, t } from "@/i18n"
import { computed, nextTick, reactive, ref, shallowRef, watch } from "vue"
import { useRouter } from "vue-router"
import { useDisplay } from "vuetify"
import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { buildPassages, loadAllContextRows, THEMES } from "@/assets/suraContexts"
import { ADDRESSEES, afterPreposition, loadMentions, PROPHETS, threadMentions } from "@/assets/contextMentions"

const props = defineProps({ modelValue: Boolean })
const emit = defineEmits(["update:modelValue"])

const router = useRouter()
const { xs } = useDisplay()
const store = useStore()
const dataStore = useDataStore()

const toItems = (names) =>
  Object.entries(names).map(([value, title]) => ({ value, title: t(title) }))
const fields = [
  { type: "prophet", label: t("يُذكر"), items: toItems(PROPHETS) },
  { type: "to", label: t("النداء إلى"), items: toItems(ADDRESSEES) },
  {
    type: "theme",
    label: t("الموضوع"),
    items: Object.entries(THEMES).map(([value, { name }]) => ({ value, title: t(name) })),
  },
]
const chosen = reactive({ prophet: null, to: null, theme: null })
const isChosen = computed(() => !!(chosen.prophet || chosen.to || chosen.theme))

// Opening starts from the thread the reader is following.
watch(
  () => props.modelValue,
  (open) => {
    const thread = store.getContextThread
    if (!open || !thread) return
    Object.assign(chosen, { prophet: null, to: null, theme: null, [thread.type]: thread.key })
  },
  { immediate: true },
)

// The passage with the exact verses that match, or null.
const matchIn = (passage) => {
  if (chosen.theme && passage.theme !== chosen.theme) return null
  const threads = ["prophet", "to"]
    .filter((type) => chosen[type])
    .map((type) => threadMentions(passage, { type, key: chosen[type] }))
  if (threads.some((mentions) => !mentions.length)) return null
  const mentions = threads.flat()
  if (!mentions.length) {
    const { from, to, range } = passage
    return { ...passage, goTo: from, shownRange: range, verses: to - from + 1 }
  }
  const verses = new Set()
  for (const { parts } of mentions) {
    for (const [from, to] of parts) for (let v = from; v <= to; v++) verses.add(v)
  }
  return {
    ...passage,
    goTo: Math.min(...verses),
    shownRange: [...new Set(mentions.map(({ range }) => range))].join(comma),
    verses: verses.size,
  }
}
const describe = ({ type, name, byName }) =>
  type === "to" ? t("من {by} إلى {to}", { by: afterPreposition(byName), to: afterPreposition(name) }) : name

// Sura names and verse counts come from the Quran data already loaded.
const suras = computed(() => {
  const map = new Map()
  for (const { fileName } of dataStore.getOneQuranFile) {
    const number = parseInt(fileName)
    const sura = map.get(number) || { number, name: fileName.replace(/^\d+/, ""), verses: 0 }
    sura.verses++
    map.set(number, sura)
  }
  return map
})

const allRows = shallowRef(null)
const mentions = shallowRef({})
const loading = ref(false)
watch(
  () => props.modelValue,
  async (open) => {
    if (!open || allRows.value) return
    loading.value = true
    const [rows, allMentions] = await Promise.all([loadAllContextRows(), loadMentions()])
    mentions.value = allMentions
    allRows.value = rows
    loading.value = false
  },
  { immediate: true },
)

const results = computed(() => {
  if (!allRows.value || !isChosen.value) return []
  return [...suras.value.values()]
    .map((sura) => ({
      ...sura,
      passages: buildPassages(
        allRows.value[sura.number] || [],
        sura.verses,
        mentions.value[sura.number],
      )
        .map(matchIn)
        .filter(Boolean),
    }))
    .filter((sura) => sura.passages.length)
})

const total = computed(() => {
  const passages = results.value.flatMap((sura) => sura.passages)
  return {
    passages: passages.length,
    verses: passages.reduce((sum, passage) => sum + passage.verses, 0),
  }
})

const goTo = async (suraNumber, verseIndex) => {
  emit("update:modelValue", false)
  const { tarteel } = store.getTarget
  const to = { params: { suraNumber, verseIndex }, query: tarteel ? { tarteel } : {} }
  leaveNow()
  store.setActiveSuraTab("suraText")
  await router.push({ name: "sura", ...to })
  // The text tab may already be open, so nothing else scrolls to the verse.
  await nextTick()
  await new Promise((resolve) => requestAnimationFrame(resolve))
  document
    .getElementById(`v${verseIndex}`)
    ?.scrollIntoView({ block: "center", behavior: "smooth" })
}
</script>

<style scoped>
.filter-field {
  flex: 1 1 220px;
}


.passage {
  text-align: start;
}

.passage:hover,
.passage:focus-visible {
  background: rgb(var(--v-theme-active-row));
}

.range {
  flex: 0 0 56px;
}
</style>
