<!--
  Bawabat (بوابات): verses that share the two names of Allah they end with, and the path of
  these gates through a sura. The page shows what stands in the verses and around them;
  what a gate means is left to the reader.
-->
<template>
  <v-container fluid class="bawabat pa-0">
    <div class="panes" :class="{ narrow: smAndDown }">
      <aside v-show="!smAndDown || !(gate || sura)" class="gates-list pa-3">
        <component :is="gate || sura ? 'h2' : 'h1'" class="text-h5">{{ t("بوابات") }}</component>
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
          :model-value="gate ? null : sura"
          :items="surasWithGates"
          :label="t('بوابات سورة')"
          :custom-filter="(title, typed) => title.includes(typed.trim()) || holds(typed)(title)"
          prepend-inner-icon="mdi-map-marker-path"
          density="compact"
          variant="outlined"
          hide-details
          clearable
          class="mb-2"
          @update:model-value="router.push({ name: 'bawabat', query: $event ? { sura: $event } : {} })"
        />
        <v-list density="compact" class="py-0" bg-color="transparent">
          <v-list-item v-for="item in shownGates" :key="item.key" :to="linkTo(item)" :active="item === gate" color="primary">
            <v-list-item-title class="text-h6" dir="rtl">{{ item.label }}</v-list-item-title>
            <v-list-item-subtitle v-if="aboutOf(item)" class="about" dir="rtl" lang="ar">{{ aboutOf(item) }}</v-list-item-subtitle>
            <template #append>
              <span class="text-caption text-medium-emphasis ms-4">{{ item.refs.length }}</span>
            </template>
          </v-list-item>
        </v-list>
        <p v-if="!shownGates.length" class="text-body-2">{{ t("لا توجد بوابة بهذا الاسم.") }}</p>

        <details v-if="!filter" class="mt-3" :open="isOthersOpen" @toggle="isOthersOpen = $event.target.open">
          <summary class="text-body-2">{{ t("الألفاظ نفسها في غير الله") }}</summary>
          <v-list density="compact" class="py-0" bg-color="transparent">
            <v-list-item v-for="item in OTHERS" :key="item.key" :to="verseLink(item.refs[0])">
              <v-list-item-title dir="rtl">{{ item.label }}</v-list-item-title>
              <v-list-item-subtitle v-if="content?.verses[item.refs[0]]" class="about" dir="rtl" lang="ar">
                {{ content.verses[item.refs[0]].about }}
              </v-list-item-subtitle>
              <template #append>
                <span class="text-caption text-medium-emphasis ms-4">{{ item.refs[0] }}</span>
              </template>
            </v-list-item>
          </v-list>
        </details>
        <p class="text-caption text-medium-emphasis mt-3">
          {{ t("{gates} بوابة في {verses} آية. قائمة أولية لم تُراجع بعد.", totals) }}
        </p>
      </aside>

      <GateStudy
        v-if="gate"
        :key="gate.key"
        v-model:opened="opened"
        :gate="gate"
        :content="content"
        :verse-at="verseAt"
        :passage-at="passageAt"
        :sura-name="suraName"
      />
      <SuraGates v-else-if="sura" :sura="sura" :name="suraName(sura)" :content="content" :passage-at="passageAt" />
      <!-- Nothing chosen yet: a few questions to begin with. -->
      <section v-else-if="!smAndDown" class="start pa-6">
        <p class="text-body-1 text-medium-emphasis">
          {{ t("اختر بوابة لترى آياتها، أو سورة لترى بواباتها بالترتيب.") }}
        </p>
        <template v-if="questions.length">
          <h2 class="text-subtitle-1 mt-6 mb-2">{{ t("أو ابدأ من سؤال") }}</h2>
          <router-link v-for="item in questions" :key="item.gate.key" class="question" :to="item.to" dir="rtl" lang="ar">
            {{ item.text }}
            <span class="text-caption text-medium-emphasis d-block">{{ item.gate.label }}</span>
          </router-link>
          <p class="text-caption text-medium-emphasis">{{ t("قراءة أولى كتبها مساعدٌ ذكيّ من نص الآيات وحده، ولم تُراجع بعد.") }}</p>
        </template>
      </section>
    </div>
  </v-container>
</template>

<script setup>
import { computed, onMounted, ref, shallowRef } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useDisplay } from "vuetify"
import { t } from "@/i18n"
import { loadMentions } from "@/assets/contextMentions"
import { buildPassages, loadAllContextRows } from "@/assets/suraContexts"
import { useReturn } from "@/hooks/useWayBack"
import { useDataStore } from "@/stores/dataStore"
import { GATES, OTHERS, gateByKey, refOf } from "@/utils/gates"
import { holds } from "@/utils/looseText"
import GateStudy from "@/components/Bawabat/GateStudy.vue"
import SuraGates from "@/components/Bawabat/SuraGates.vue"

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
const verseLink = (ref) => {
  const [suraNumber, verseIndex] = ref.split(":")
  return { name: "sura", params: { suraNumber, verseIndex }, query: { detail: "true" } }
}

const verseByRef = computed(() => new Map(dataStore.getOneQuranFile.map((verse) => [refOf(verse), verse])))
const verseAt = (number, verse) => verseByRef.value.get(`${number}:${verse}`)
const suraName = (number) => dataStore.getQuranIndex[number]?.suraName || ""
const surasWithGates = computed(() =>
  [...new Set(GATES.flatMap((item) => item.refs.map((ref) => parseInt(ref, 10))))]
    .sort((a, b) => a - b)
    .map((number) => ({ value: number, title: `${number}. ${suraName(number)}` })),
)

// What a first reading found in the verses, and the passages they stand in.
const content = shallowRef(null)
const passages = shallowRef(new Map())
onMounted(async () => {
  import("@/assets/gateStudy.json").then((file) => (content.value = file.default))
  const [rows, mentions] = await Promise.all([loadAllContextRows(), loadMentions()])
  passages.value = new Map(
    Object.keys(rows).map((number) => [Number(number), buildPassages(rows[number], Infinity, mentions[number])]),
  )
})
const passageAt = (number, verse) =>
  passages.value.get(number)?.find(({ from, to }) => from <= verse && to >= verse) || null
const aboutOf = (item) => content.value?.gates[item.key]?.about

const QUESTIONS = 6
const questions = computed(() =>
  GATES.flatMap((item) => {
    const ask = content.value?.gates[item.key]?.asks[0]
    return ask ? [{ gate: item, text: ask.text, to: { name: "bawabat", query: { gate: item.key, ask: "1" } } }] : []
  }).slice(0, QUESTIONS),
)

// Back to a gate: the same verses open, the lists where they were.
const opened = ref([])
const isOthersOpen = ref(false)
useReturn("bawabat", {
  page: "bawabat",
  scroll: [".gates-list", ".study", ".study-lens", ".study-verses", ".sura-gates"],
  state: { filter, opened, isOthersOpen },
  fresh: () => (opened.value = []),
})
</script>

<style scoped>
.bawabat {
  height: calc(100dvh - var(--v-layout-top));
}
.panes {
  display: grid;
  grid-template-columns: minmax(220px, 270px) minmax(0, 1fr);
  height: 100%;
}
.panes.narrow {
  grid-template-columns: minmax(0, 1fr);
}
.gates-list,
.sura-gates,
.start {
  min-height: 0;
  overflow-y: auto;
}
.gates-list {
  border-inline-end: 1px solid rgba(var(--v-theme-on-surface), 0.1);
}
.about {
  white-space: normal;
  -webkit-line-clamp: 3;
}
.question {
  display: block;
  max-width: 640px;
  padding: 10px 12px;
  border-radius: 8px;
  color: inherit;
  text-decoration: none;
  line-height: 1.9;
}
.question:hover,
.question:focus-visible {
  background: rgba(var(--v-theme-on-surface), 0.05);
}
summary {
  padding-block: 6px;
  cursor: pointer;
}
</style>
