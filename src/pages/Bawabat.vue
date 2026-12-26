<!--
  Bawabat (بوابات): verses that share the two names of Allah they end with, and
  the path of these gates through a sura. The page counts and shows; what a gate
  means is left to the reader.
-->
<template>
  <v-container fluid class="bawabat px-2 py-0">
    <div class="panes" :class="{ narrow: smAndDown }">
      <aside v-show="!smAndDown || !(gate || sura)" class="pane pa-3">
        <h1 class="text-h5">{{ t("بوابات") }}</h1>
        <p class="text-body-2 text-medium-emphasis mb-3">
          {{ t("آيات كثيرة تنتهي باسمين من أسماء الله معًا. كل اقتران بوابة: ادخل منها وانظر ما الذي يجمع آياتها.") }}
        </p>
        <v-text-field
          v-model="filter"
          :label="t('ابحث عن اسم')"
          prepend-inner-icon="mdi-magnify"
          density="compact"
          variant="outlined"
          hide-details
          clearable
          class="mb-2"
        />
        <v-autocomplete
          :model-value="sura"
          :items="surasWithGates"
          :label="t('بوابات سورة')"
          prepend-inner-icon="mdi-map-marker-path"
          density="compact"
          variant="outlined"
          hide-details
          clearable
          class="mb-2"
          @update:model-value="go({ sura: $event })"
        />
        <v-list density="compact" class="py-0" bg-color="transparent">
          <v-list-item
            v-for="item in shownGates"
            :key="item.key"
            :to="linkTo(item)"
            :active="item === gate"
            color="primary"
          >
            <v-list-item-title class="arabic text-h6">{{ item.label }}</v-list-item-title>
            <template #append>
              <span class="text-caption text-medium-emphasis ms-4">{{ item.refs.length }}</span>
            </template>
          </v-list-item>
        </v-list>
        <p v-if="!shownGates.length" class="text-body-2">{{ t("لا توجد بوابة بهذا الاسم.") }}</p>

        <details v-if="!filter" class="mt-3">
          <summary class="text-body-2">{{ t("الألفاظ نفسها في غير الله") }}</summary>
          <button
            v-for="item in OTHERS"
            :key="item.key"
            type="button"
            class="line d-flex w-100 py-1"
            @click="openVerse(verseByRef.get(item.refs[0]))"
          >
            <span class="arabic">{{ item.label }}</span>
            <span class="text-caption text-medium-emphasis ms-auto">{{ item.refs[0] }}</span>
          </button>
        </details>
        <p class="text-caption text-medium-emphasis mt-3">
          {{ t("{gates} بوابة في {verses} آية. قائمة أولية لم تُراجع بعد.", totals) }}
        </p>
      </aside>

      <section v-if="gate || sura" ref="main" class="pane pa-3">
        <v-btn v-if="smAndDown" size="small" variant="tonal" class="mb-2" :to="{ name: 'bawabat' }">
          <v-icon start :icon="isEnglish ? 'mdi-arrow-left' : 'mdi-arrow-right'" />
          {{ t("كل البوابات") }}
        </v-btn>

        <!-- The path of the gates through one sura. -->
        <template v-if="!gate">
          <h2 class="text-h5">{{ t("بوابات سورة") }} <bdi>{{ suraNames.get(sura) }}</bdi></h2>
          <p class="text-body-2 text-medium-emphasis mb-3">
            {{ t("بترتيب القراءة: ما البوابة التي تنتقل إليها السورة، ومتى تعود؟") }}
          </p>
          <div class="d-flex flex-wrap ga-1 mb-3">
            <v-chip
              v-for="item in pathCounts"
              :key="item.gate.key"
              size="small"
              class="arabic"
              :variant="item.gate.key === followed ? 'flat' : 'tonal'"
              :color="item.gate.key === followed ? 'primary' : undefined"
              :aria-pressed="item.gate.key === followed"
              @click="followed = item.gate.key === followed ? '' : item.gate.key"
            >
              {{ item.gate.label }} ({{ item.count }})
            </v-chip>
          </div>
          <ol class="path">
            <li
              v-for="step in path"
              :key="step.verse"
              class="line d-flex align-center flex-wrap py-2"
              :class="{ dim: followed && step.gate.key !== followed }"
            >
              <button
                type="button"
                class="number"
                :aria-label="t('الآية {n}', { n: step.verse })"
                @click="openVerse(verseByRef.get(`${sura}:${step.verse}`))"
              >
                {{ step.verse }}
              </button>
              <router-link :to="linkTo(step.gate)" class="arabic text-h6 mx-3">{{ step.gate.label }}</router-link>
              <span v-if="step.context" class="text-body-2 text-medium-emphasis" dir="rtl">
                <v-icon icon="mdi-circle" size="8" :color="step.context.color" />
                {{ step.context.title }}
              </span>
            </li>
          </ol>
        </template>

        <!-- One gate. -->
        <template v-else>
          <div class="d-flex align-center ga-2">
            <h2 class="text-h4"><bdi>{{ gate.label }}</bdi></h2>
            <v-btn
              class="ms-auto"
              size="small"
              variant="tonal"
              prepend-icon="mdi-pencil-outline"
              @click="isNoteOpen = true"
            >
              {{ t("ملاحظتي") }}
            </v-btn>
          </div>
          <p class="text-body-2 text-medium-emphasis mb-2">
            {{ t("الآيات: {verses} · السور: {suras}", { verses: verses.length, suras: suras.length }) }}
          </p>
          <blockquote v-if="note" class="note pa-2 mb-3" dir="auto">{{ note }}</blockquote>
          <UserNote v-model="isNoteOpen" :word="gate.label" />

          <section class="patterns">
            <!-- The whole Quran, sura by sura. The chips below say the same in words. -->
            <div class="strip" dir="rtl" aria-hidden="true">
              <span
                v-for="n in 114"
                :key="n"
                class="bar"
                :title="countIn.get(n) ? `${suraNames.get(n)} (${countIn.get(n)})` : undefined"
                :style="{ height: countIn.get(n) ? `${30 + (70 * countIn.get(n)) / most}%` : '4px' }"
                :class="{ on: countIn.get(n), chosen: n === sura }"
                @click="countIn.get(n) && toggleSura(n)"
              />
            </div>
            <div class="d-flex flex-wrap ga-1 mb-3">
              <v-chip
                v-for="item in shownSuras"
                :key="item.number"
                size="small"
                class="arabic"
                :variant="item.number === sura ? 'flat' : 'tonal'"
                :color="item.number === sura ? 'primary' : undefined"
                :aria-pressed="item.number === sura"
                @click="toggleSura(item.number)"
              >
                {{ item.name }} ({{ item.count }})
              </v-chip>
              <v-btn
                v-if="suras.length > shownSuras.length"
                size="x-small"
                variant="text"
                class="align-self-center"
                @click="allSuras = true"
              >
                {{ t("عرض الباقي ({n})", { n: suras.length - shownSuras.length }) }}
              </v-btn>
            </div>

            <!-- The verses come first; what repeats in them can be opened. -->
            <details class="more-patterns" :open="arePatternsOpen" @toggle="arePatternsOpen = $event.target.open">
              <summary class="text-body-2">{{ t("ما يتكرر في هذه الآيات، وبوابات مجاورة") }}</summary>
            <div class="grid">
              <div v-if="leads.length">
                <h3 class="text-subtitle-2">{{ t("ما يسبق الاسمين") }}</h3>
                <div class="d-flex flex-wrap ga-1">
                  <v-chip
                    v-for="item in leads"
                    :key="item.key"
                    size="small"
                    class="arabic"
                    :variant="item.key === lead ? 'flat' : 'tonal'"
                    :color="item.key === lead ? 'primary' : undefined"
                    :aria-pressed="item.key === lead"
                    @click="lead = item.key === lead ? '' : item.key"
                  >
                    {{ item.label }} ({{ item.count }})
                  </v-chip>
                </div>
              </div>
              <div v-if="roots.length">
                <h3 class="text-subtitle-2">{{ t("جذور تعود في هذه الآيات") }}</h3>
                <div class="d-flex flex-wrap ga-1">
                  <v-chip
                    v-for="item in roots"
                    :key="item.root"
                    size="small"
                    class="arabic"
                    :variant="item.root === marked ? 'flat' : 'tonal'"
                    :color="item.root === marked ? 'primary' : undefined"
                    :aria-pressed="item.root === marked"
                    @click="marked = item.root === marked ? '' : item.root"
                  >
                    {{ item.root }} ({{ item.verses }})
                  </v-chip>
                </div>
                <p class="text-caption text-medium-emphasis mb-0">
                  {{ t("أكثر مما في القرآن كله. اختر جذرًا لترى آياته.") }}
                </p>
              </div>
              <div v-if="themes.length">
                <h3 class="text-subtitle-2">{{ t("السياقات التي ترد فيها") }}</h3>
                <div v-for="theme in themes" :key="theme.key" class="d-flex align-center ga-2 text-body-2">
                  <v-icon icon="mdi-circle" size="10" :color="theme.color" />
                  {{ theme.name }}
                  <span class="text-caption text-medium-emphasis">{{ theme.count }}</span>
                </div>
              </div>
              <div>
                <h3 class="text-subtitle-2">{{ t("بوابات مجاورة") }}</h3>
                <div v-if="reversed" class="mb-1">
                  <router-link :to="linkTo(reversed)" class="arabic">{{ reversed.label }}</router-link>
                  <span class="text-caption text-medium-emphasis ms-1">
                    {{ t("الترتيب معكوس") }} · {{ reversed.refs.length }}
                  </span>
                </div>
                <template v-for="side in neighbours" :key="side.name">
                  <div v-if="side.gates.length" class="mb-1">
                    <span class="text-caption text-medium-emphasis">
                      {{ t("مع") }} <span class="arabic">{{ side.name }}</span>:
                    </span>
                    <template v-for="(other, i) in side.gates" :key="other.key">
                      <router-link :to="linkTo(other)" class="arabic">{{ other.label }}</router-link>
                      <template v-if="i < side.gates.length - 1">{{ comma }}</template>
                    </template>
                  </div>
                </template>
              </div>
            </div>
            </details>
          </section>

          <div class="d-flex align-center flex-wrap ga-2 my-3">
            <v-btn-toggle
              v-if="withArticle && withArticle < verses.length"
              v-model="form"
              mandatory
              density="compact"
              variant="outlined"
              color="primary"
            >
              <v-btn value="all" size="small">{{ t("الكل") }} ({{ verses.length }})</v-btn>
              <v-btn value="with" size="small">{{ t("مع ال") }} ({{ withArticle }})</v-btn>
              <v-btn value="without" size="small">{{ t("دون ال") }} ({{ verses.length - withArticle }})</v-btn>
            </v-btn-toggle>
            <span v-else class="text-body-2">
              {{ withArticle ? t("ترد مع ال في كل آياتها.") : t("ترد دون ال في كل آياتها.") }}
            </span>
            <template v-if="isFiltered">
              <span class="text-body-2" aria-live="polite">
                {{ t("تظهر {n} من {all}", { n: shownVerses.length, all: verses.length }) }}
              </span>
              <v-btn size="small" variant="text" prepend-icon="mdi-close" @click="showAll">
                {{ t("إظهار الكل") }}
              </v-btn>
            </template>
          </div>

          <button
            v-for="verse in shownVerses"
            :key="verse.ref"
            type="button"
            class="line verse w-100 py-3"
            @click="openVerse(verse)"
          >
            <span class="text" dir="rtl" lang="ar">{{ verse.start }}<mark>{{ verse.ending }}</mark></span>
            <span class="text-caption text-medium-emphasis d-block" dir="rtl">
              {{ verse.suraName }} {{ verse.ref }}
            </span>
          </button>
          <p v-if="!shownVerses.length" class="text-body-2">{{ t("لا آية تجمع هذه الاختيارات.") }}</p>

          <section v-if="others.length" class="mt-4">
            <h3 class="text-subtitle-2">{{ t("الألفاظ نفسها في غير الله") }}</h3>
            <button
              v-for="verse in others"
              :key="verse.ref"
              type="button"
              class="line verse w-100 py-3"
              @click="openVerse(verse)"
            >
              <span class="text" dir="rtl" lang="ar">{{ verse.start }}{{ verse.ending }}</span>
              <span class="text-caption text-medium-emphasis d-block" dir="rtl">
                {{ verse.suraName }} {{ verse.ref }}
              </span>
            </button>
          </section>
        </template>
      </section>
      <section v-else-if="!smAndDown" class="pane d-flex align-center justify-center text-medium-emphasis">
        {{ t("اختر بوابة لترى آياتها، أو سورة لترى بواباتها بالترتيب.") }}
      </section>
    </div>
  </v-container>
</template>

<script setup>
import { holds } from "@/utils/looseText"
import { computed, nextTick, onMounted, ref, shallowRef, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useDisplay } from "vuetify"
import { comma, isEnglish, t } from "@/i18n"
import { useDataStore } from "@/stores/dataStore"
import { useNotesStore } from "@/stores/notesStore"
import { loadAllContextRows, THEMES } from "@/assets/suraContexts"
import { rootIndex } from "@/utils/rootFamily"
import {
  GATES,
  OTHERS,
  gateByKey,
  leadsOf,
  neighboursOf,
  othersOf,
  pathOf,
  readVerse,
  refOf,
  returningRoots,
  reversedOf,
} from "@/utils/gates"
import UserNote from "@/components/UserNote.vue"

const route = useRoute()
const router = useRouter()
const { smAndDown } = useDisplay()
const dataStore = useDataStore()

const totals = {
  gates: GATES.length,
  verses: GATES.reduce((sum, item) => sum + item.refs.length, 0),
}

// العليم and عليم find the same gates.
const filter = ref("")
const shownGates = computed(() => {
  const isWanted = holds((filter.value || "").replace(/(^|\s)ال(?=\S)/g, "$1"))
  return GATES.filter((item) => isWanted(item.label))
})

// The address names the gate and the sura, so Back and a shared link work.
const gate = computed(() => gateByKey(route.query.gate))
const sura = computed(() => {
  const number = Number(route.query.sura)
  return number >= 1 && number <= 114 ? number : null
})
const linkTo = (item) => ({ name: "bawabat", query: { gate: item.key } })
const go = (query) =>
  router.push({
    name: "bawabat",
    query: Object.fromEntries(Object.entries(query).filter(([, value]) => value)),
  })
const toggleSura = (number) =>
  go({ gate: gate.value.key, sura: number === sura.value ? null : number })

const verseByRef = computed(() => new Map(dataStore.getOneQuranFile.map((v) => [refOf(v), v])))
const suraNames = computed(
  () => new Map(dataStore.getOneQuranFile.map((v) => [parseInt(v.fileName, 10), v.fileName.replace(/[0-9]/g, "")])),
)
const surasWithGates = computed(() =>
  [...new Set(GATES.flatMap((item) => item.refs.map((ref) => parseInt(ref, 10))))]
    .sort((a, b) => a - b)
    .map((number) => ({ value: number, title: `${number}. ${suraNames.value.get(number) || ""}` })),
)

const contexts = shallowRef({})
onMounted(async () => (contexts.value = await loadAllContextRows()))
const contextOf = (number, verse) => {
  const row = (contexts.value[number] || []).findLast(([from]) => from <= verse)
  return row && { theme: row[1], title: row[2], color: THEMES[row[1]].color }
}

// One sura: its gates in reading order.
const followed = ref("")
const path = computed(() =>
  sura.value
    ? pathOf(sura.value).map((step) => ({ ...step, context: contextOf(sura.value, step.verse) }))
    : [],
)
const pathCounts = computed(() => {
  const counts = new Map()
  for (const { gate: item } of path.value) counts.set(item, (counts.get(item) || 0) + 1)
  return [...counts].map(([item, count]) => ({ gate: item, count })).sort((a, b) => b.count - a.count)
})

// One gate: its verses and what returns in them.
const read = (refs) =>
  refs.map((ref) => verseByRef.value.get(ref)).filter(Boolean).map(readVerse)
const verses = computed(() => read(gate.value?.refs || []))
const others = computed(() => (gate.value ? read(othersOf(gate.value).flatMap((item) => item.refs)) : []))
const withArticle = computed(() => verses.value.filter(({ article }) => article).length)
const reversed = computed(() => gate.value && reversedOf(gate.value))
const neighbours = computed(() => (gate.value ? neighboursOf(gate.value) : []))
const leads = computed(() => leadsOf(verses.value))
const roots = computed(() => (gate.value ? returningRoots(gate.value, verses.value) : []))

const MANY = 14
const allSuras = ref(false)
const countIn = computed(() => {
  const counts = new Map()
  for (const { sura: number } of verses.value) counts.set(number, (counts.get(number) || 0) + 1)
  return counts
})
const most = computed(() => Math.max(1, ...countIn.value.values()))
const suras = computed(() =>
  [...countIn.value]
    .map(([number, count]) => ({ number, count, name: suraNames.value.get(number) }))
    .sort((a, b) => b.count - a.count || a.number - b.number),
)
const shownSuras = computed(() =>
  allSuras.value || suras.value.length <= MANY + 2
    ? suras.value
    : suras.value.filter(({ number }, i) => i < MANY || number === sura.value),
)
const themes = computed(() => {
  const counts = new Map()
  for (const { sura: number, verseIndex } of verses.value) {
    const theme = contextOf(number, verseIndex)?.theme
    if (theme) counts.set(theme, (counts.get(theme) || 0) + 1)
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([key, count]) => ({ key, count, name: t(THEMES[key].name), color: THEMES[key].color }))
})

const form = ref("all")
const lead = ref("")
const marked = ref("")
const arePatternsOpen = ref(false)
const shownVerses = computed(() => {
  const places = marked.value && rootIndex().get(marked.value)?.verses
  return verses.value.filter(
    (verse) =>
      (form.value === "all" || verse.article === (form.value === "with")) &&
      (!sura.value || verse.sura === sura.value) &&
      (!lead.value || verse.lead?.key === lead.value) &&
      (!places || places.has(verse.verseNumberToQuran)),
  )
})
const isFiltered = computed(() => shownVerses.value.length < verses.value.length)
const reset = () => {
  form.value = "all"
  lead.value = ""
  marked.value = ""
  arePatternsOpen.value = false
}
const showAll = () => {
  reset()
  if (sura.value) go({ gate: gate.value.key })
}

const isNoteOpen = ref(false)
const notes = useNotesStore()
const note = computed(() => gate.value && notes.getNoteByWord(gate.value.label)?.note)

const main = ref(null)
watch([gate, () => !gate.value && sura.value], async () => {
  reset()
  followed.value = ""
  allSuras.value = false
  await nextTick()
  main.value?.scrollTo({ top: 0 })
})

const openVerse = (verse) =>
  verse &&
  router.push({
    name: "sura",
    params: { suraNumber: parseInt(verse.fileName, 10), verseIndex: verse.verseIndex },
    query: { detail: "true" },
  })
</script>

<style scoped>
.bawabat {
  height: calc(100dvh - var(--v-layout-top));
}
.panes {
  display: grid;
  grid-template-columns: minmax(230px, 300px) minmax(0, 1fr);
  gap: 8px;
  height: 100%;
}
.panes.narrow {
  grid-template-columns: minmax(0, 1fr);
}
.pane {
  min-height: 0;
  overflow-y: auto;
}
aside {
  border-inline-end: 1px solid rgba(var(--v-theme-on-surface), 0.1);
}
.arabic {
  direction: rtl;
  unicode-bidi: isolate;
}
a.arabic {
  color: rgb(var(--v-theme-primary));
}
.patterns {
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  border-radius: 8px;
  padding: 12px;
}
.strip {
  display: flex;
  align-items: flex-end;
  gap: 1px;
  height: 44px;
  margin-bottom: 8px;
}
.bar {
  flex: 1;
  background: rgba(var(--v-theme-on-surface), 0.15);
}
.bar.on {
  background: rgba(var(--v-theme-primary), 0.65);
  cursor: pointer;
}
.bar.chosen {
  background: rgb(var(--v-theme-primary));
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}
.line {
  text-align: start;
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.1);
}
.line:hover,
.line:focus-visible {
  background: rgb(var(--v-theme-active-row));
}
.path {
  padding: 0;
  list-style: none;
}
.path .number {
  min-width: 44px;
  min-height: 32px;
  border-radius: 16px;
  background: rgba(var(--v-theme-on-surface), 0.08);
}
.dim {
  opacity: 0.35;
}
.note {
  white-space: pre-wrap;
  border-inline-start: 3px solid rgb(var(--v-theme-primary));
}
.text {
  display: block;
  font-size: 1.2rem;
  line-height: 2;
}
/* Colour only: the words keep their place and shape. */
mark {
  color: inherit;
  background: rgba(var(--v-theme-primary), 0.22);
}
summary {
  padding-block: 6px;
  cursor: pointer;
}
</style>
