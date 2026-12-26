<!-- One gate, to study. Its verses can be looked at in several ways: what they share, how
     the two names are said, where the verses stand, their roots, their suras. A line that
     is chosen on one side shows its verses on the other, with the words that show it. -->
<template>
  <section class="study" :class="{ wide: isWide }">
    <header class="pa-3 pb-0">
      <div class="d-flex align-center flex-wrap ga-2">
        <h1 class="text-h4"><bdi>{{ gate.label }}</bdi></h1>
        <span class="text-body-2 text-medium-emphasis">
          {{ t("الآيات: {verses} · السور: {suras}", { verses: verses.length, suras: suras.length }) }}
        </span>
        <v-spacer />
        <v-btn v-if="showList" size="small" variant="text" prepend-icon="mdi-door" :to="{ name: 'bawabat' }">
          {{ t("كل البوابات") }}
        </v-btn>
        <v-btn size="small" variant="tonal" prepend-icon="mdi-pencil-outline" @click="isNoteOpen = true">
          {{ t("ملاحظتي") }}
        </v-btn>
      </div>
      <p v-if="study?.about" class="text-body-1 mt-1 mb-0" dir="rtl" lang="ar">{{ study.about }}</p>
      <blockquote v-if="note" class="note pa-2 mt-2">{{ note }}</blockquote>
      <UserNote v-model="isNoteOpen" :word="gate.label" />
    </header>

    <div class="columns">
      <div class="study-lens px-3 pb-3">
        <!-- All ways in sight, not some of them behind an arrow. -->
        <div class="ways d-flex flex-wrap ga-1 py-2">
          <v-btn
            v-for="item in lenses"
            :key="item.key"
            size="small"
            :variant="item.key === lens ? 'tonal' : 'text'"
            :color="item.key === lens ? 'primary' : undefined"
            :aria-pressed="item.key === lens"
            class="px-2"
            @click="pick('by', item.key)"
          >
            {{ item.label }}
          </v-btn>
        </div>

        <template v-if="lens === 'threads'">
          <GateLens :rows="threads" :picked="query.thread" :total="verses.length" v-bind="size" @pick="pick('thread', $event)" />
          <GateAsks v-if="study.asks.length" :asks="study.asks" :picked="query.ask" @pick="pick('ask', $event)" />
        </template>

        <template v-else-if="lens === 'forms'">
          <GateLens class="openings" :rows="forms" :picked="query.form" :total="verses.length" v-bind="size" @pick="pick('form', $event)" />
          <template v-if="articles.length > 1">
            <h2 class="text-subtitle-2 mt-3">{{ t("مع ال ودونها") }}</h2>
            <GateLens class="openings" :rows="articles" :picked="query.article" :total="verses.length" v-bind="size" @pick="pick('article', $event)" />
          </template>
          <GateAsks v-if="!threads.length && study?.asks.length" :asks="study.asks" :picked="query.ask" @pick="pick('ask', $event)" />
        </template>

        <template v-else-if="lens === 'contexts'">
          <h2 class="text-subtitle-2 mt-2">{{ t("موضوع المقطع الذي ترد فيه") }}</h2>
          <GateLens :rows="themes" :picked="query.theme" :total="verses.length" v-bind="size" @pick="pick('theme', $event)" />
          <template v-if="stories.length">
            <h2 class="text-subtitle-2 mt-3">{{ t("في ذكر الأنبياء") }}</h2>
            <GateLens :rows="stories" :picked="query.story" :total="verses.length" v-bind="size" @pick="pick('story', $event)" />
          </template>
          <template v-if="calls.length">
            <h2 class="text-subtitle-2 mt-3">{{ t("في نداءٍ لـ") }}</h2>
            <GateLens :rows="calls" :picked="query.call" :total="verses.length" v-bind="size" @pick="pick('call', $event)" />
          </template>
        </template>

        <template v-else-if="lens === 'roots'">
          <template v-if="echoes.length">
            <h2 class="text-subtitle-2 mt-2">{{ t("جذر الاسم نفسه في الآية") }}</h2>
            <GateLens class="openings" :rows="echoes" :picked="query.root" :total="verses.length" v-bind="size" @pick="pick('root', $event)" />
          </template>
          <template v-if="back.length">
            <h2 class="text-subtitle-2 mt-3">{{ t("جذور تعود هنا أكثر مما في القرآن كله") }}</h2>
            <GateLens class="openings" :rows="back" :picked="query.root" :total="verses.length" :most="8" v-bind="size" @pick="pick('root', $event)" />
          </template>
          <details class="mt-3" :open="!echoes.length && !back.length">
            <summary class="text-body-2">{{ t("كل جذور هذه الآيات ({n})", { n: roots.all.length }) }}</summary>
            <div class="d-flex flex-wrap ga-1 pt-1" dir="rtl">
              <v-chip
                v-for="item in roots.all"
                :key="item.root"
                size="small"
                :variant="item.root === query.root ? 'flat' : 'tonal'"
                :color="item.root === query.root ? 'primary' : undefined"
                :aria-pressed="item.root === query.root"
                @click="pick('root', item.root === query.root ? '' : item.root)"
              >
                {{ item.root }}<template v-if="item.count > 1"> ({{ item.count }})</template>
              </v-chip>
            </div>
          </details>
        </template>

        <template v-else-if="lens === 'suras'">
          <!-- The whole Quran, sura by sura. The lines below say the same in words. -->
          <div class="strip mt-3" dir="rtl" aria-hidden="true">
            <span
              v-for="n in 114"
              :key="n"
              :title="countIn.get(n) ? `${suraName(n)} (${countIn.get(n)})` : undefined"
              :style="{ height: countIn.get(n) ? `${30 + (70 * countIn.get(n)) / most}%` : '4px' }"
              :class="{ on: countIn.get(n), chosen: String(n) === query.sura }"
              @click="countIn.get(n) && pick('sura', String(n) === query.sura ? '' : String(n))"
            />
          </div>
          <GateLens :rows="suras" :picked="query.sura" :total="most" v-bind="size" @pick="pick('sura', $event)" />
        </template>

        <template v-else>
          <div v-for="group in near" :key="group.title" class="mt-2">
            <h2 class="text-subtitle-2">{{ group.title }}</h2>
            <router-link v-for="other in group.gates" :key="other.key" :to="linkTo(other)" class="near-gate">
              <span class="d-flex align-baseline">
                <span class="name" dir="rtl">{{ other.label }}</span>
                <span class="text-caption text-medium-emphasis ms-auto">{{ other.refs.length }}</span>
              </span>
              <span v-if="content?.gates[other.key]" class="text-body-2 text-medium-emphasis d-block" dir="rtl" lang="ar">
                {{ content.gates[other.key].about }}
              </span>
            </router-link>
          </div>
        </template>

        <p v-if="content" class="text-caption text-medium-emphasis mt-3 mb-0">
          {{ t("قراءة أولى كتبها مساعدٌ ذكيّ من نص الآيات وحده، ولم تُراجع بعد. اختر سطرًا لترى آياته واحكم بنفسك.") }}
        </p>
      </div>

      <div ref="list" class="study-verses px-3 pb-6">
        <div class="bar d-flex align-center flex-wrap ga-2 py-2">
          <span class="text-body-2" aria-live="polite">
            {{ picks.length ? t("تظهر {n} من {all}", { n: shownVerses.length, all: verses.length }) : ask ? t("آيات السؤال") : t("كل الآيات ({n})", { n: verses.length }) }}
          </span>
          <v-chip
            v-for="item in picks"
            :key="item.key"
            size="small"
            color="primary"
            variant="tonal"
            closable
            :close-label="t('إظهار الكل')"
            @click:close="pick(item.key, '')"
          >
            <bdi>{{ item.label }}</bdi>
          </v-chip>
          <v-btn v-if="picks.length > 1 || ask" size="small" variant="text" @click="showAll">{{ t("إظهار الكل") }}</v-btn>
          <v-spacer />
          <span class="legend text-caption" aria-hidden="true">
            <span class="lead">{{ t("ما يسبق") }}</span><span class="closing">{{ t("الخاتمة") }}</span><span class="names">{{ t("الاسمان") }}</span>
          </span>
        </div>

        <p v-if="ask" class="text-body-1 ask-text" dir="rtl" lang="ar">{{ ask.text }}</p>
        <div @click="onText">
          <GateVerse
            v-for="verse in shownVerses"
            :key="verse.ref"
            :verse="verse"
            :passage="passageOf(verse)"
            :verse-at="verseAt"
            :is-marked="markOf(verse)"
            :is-open="opened.includes(verse.ref)"
            @update:is-open="toggle(verse.ref, $event)"
          >
            <template v-if="verse.gate && verse.gate !== gate" #tag>
              <v-chip size="x-small" variant="tonal" :to="linkTo(verse.gate)">{{ verse.gate.label }}</v-chip>
            </template>
          </GateVerse>
        </div>
        <p v-if="!shownVerses.length" class="text-body-2 py-4">{{ t("لا آية تجمع هذه الاختيارات.") }}</p>

        <section v-if="others.length && !picks.length && !ask" class="mt-6" @click="onText">
          <h2 class="text-subtitle-1">{{ t("الألفاظ نفسها في غير الله") }}</h2>
          <GateVerse
            v-for="verse in others"
            :key="verse.ref"
            :verse="verse"
            :passage="passageOf(verse)"
            :verse-at="verseAt"
            :is-open="opened.includes(verse.ref)"
            @update:is-open="toggle(verse.ref, $event)"
          />
        </section>
      </div>
    </div>

    <WordSummaryMenu v-model="isWordOpen" :word="word" :target="point" />
  </section>
</template>

<script setup>
import { computed, onMounted, ref, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useDisplay } from "vuetify"
import { comma, t } from "@/i18n"
import { useWayBack } from "@/hooks/useWayBack"
import { useStore } from "@/stores/appStore"
import { useNotesStore } from "@/stores/notesStore"
import {
  FORMS,
  formsOf,
  gateOfVerse,
  neighboursOf,
  othersOf,
  readPlace,
  readVerse,
  reversedOf,
  rootsOf,
} from "@/utils/gates"
import { highlightWord, wordAtPoint } from "@/utils/wordAtPoint"
import GateAsks from "@/components/Bawabat/GateAsks.vue"
import GateLens from "@/components/Bawabat/GateLens.vue"
import GateVerse from "@/components/Bawabat/GateVerse.vue"
import UserNote from "@/components/UserNote.vue"
import WordSummaryMenu from "@/components/Word/WordSummaryMenu.vue"

const props = defineProps({
  gate: { type: Object, required: true },
  // gateStudy.json, once it has loaded.
  content: { type: Object, default: null },
  // Finds a verse of the Quran: (sura, verse) => verse.
  verseAt: { type: Function, required: true },
  // Finds the passage of a verse, with the prophets named and the calls in it.
  passageAt: { type: Function, required: true },
  suraName: { type: Function, required: true },
  // The verses whose neighbours are shown.
  opened: { type: Array, required: true },
})
const emit = defineEmits(["update:opened"])

const route = useRoute()
const router = useRouter()
const { width, smAndDown } = useDisplay()
const isWide = computed(() => width.value >= 1160)
// On a narrow screen the verses stand below the lines: few of them, without their notes.
const size = computed(() => (isWide.value ? {} : { brief: true, most: 5 }))
const { before } = useWayBack()
// On a phone the list is a page of its own; Back may lead somewhere else.
const showList = computed(
  () => smAndDown.value && !(before.value.name === "bawabat" && !before.value.query.gate && !before.value.query.sura),
)
const linkTo = (gate) => ({ name: "bawabat", query: { gate: gate.key } })

const study = computed(() => props.content?.gates[props.gate.key])
const read = (refs) =>
  refs
    .map((ref) => props.verseAt(...ref.split(":").map(Number)))
    .filter(Boolean)
    .map((verse) => {
      const gate = gateOfVerse(verse)
      return { ...readVerse(verse, props.content?.verses[`${parseInt(verse.fileName, 10)}:${verse.verseIndex}`], !!gate), gate }
    })
const verses = computed(() => read(props.gate.refs))
const others = computed(() => read(othersOf(props.gate).flatMap(({ refs }) => refs)).map((verse) => ({ ...verse, gate: null })))
const passageOf = (verse) => props.passageAt(verse.sura, verse.verseIndex)

// ---- The address holds what is chosen, so a reload, a shared link and Back keep it. ----
const query = computed(() => {
  const { by = "", thread = "", form = "", article = "", theme = "", story = "", call = "", root = "", sura = "", ask = "" } = route.query
  return { by, thread, form, article, theme, story, call, root, sura, ask }
})
const pick = (key, value) => {
  const next = { ...route.query, [key]: value || undefined }
  // A question shows its own verses, also of other gates; a filter shows those of this one.
  if (key === "ask" && value) for (const other of FILTERS) delete next[other]
  else if (key !== "by") delete next.ask
  router.replace({ query: next })
}
const FILTERS = ["thread", "form", "article", "theme", "story", "call", "root", "sura"]
const showAll = () => router.replace({ query: { gate: props.gate.key, ...(query.value.by && { by: query.value.by }) } })

// ---- The ways of looking ----
const isOne = computed(() => props.gate.refs.length === 1)
const lenses = computed(() =>
  [
    { key: "threads", label: t("ما يجمعها"), isThere: threads.value.length },
    { key: "forms", label: t("ما يسبق الاسمين"), isThere: true },
    { key: "contexts", label: t("السياق"), isThere: !isOne.value },
    { key: "roots", label: t("الجذور"), isThere: true },
    { key: "suras", label: t("السور"), isThere: !isOne.value },
    { key: "near", label: t("بوابات قريبة"), isThere: near.value.length },
  ].filter(({ isThere }) => isThere),
)
const lens = computed(() => (lenses.value.some(({ key }) => key === query.value.by) ? query.value.by : lenses.value[0].key))

const threads = computed(() =>
  (study.value?.threads || []).map(({ title, note, places }, at) => ({
    key: String(at + 1),
    title,
    note,
    count: places.split(" ").length,
    isArabic: true,
  })),
)
const MOST_OPENINGS = 6
const said = (list) =>
  list.slice(0, MOST_OPENINGS).map(([words, n]) => (n > 1 ? `${words} (${n})` : words)).join(" · ") +
  (list.length > MOST_OPENINGS ? " …" : "")
const forms = computed(() =>
  formsOf(verses.value).map(({ key, count, openings }) => ({
    key,
    title: t(FORMS[key]),
    count,
    note: said(openings),
  })),
)
const endingOf = (isWith) => {
  const verse = verses.value.find(({ article }) => article === isWith)
  return verse ? verse.words.slice(verse.names).join("").trim() : ""
}
const articles = computed(() =>
  [
    { key: "with", title: t("مع ال"), isWith: true },
    { key: "without", title: t("دون ال"), isWith: false },
  ]
    .map((row) => ({
      ...row,
      count: verses.value.filter(({ article }) => article === row.isWith).length,
      note: endingOf(row.isWith),
    }))
    .filter(({ count }) => count),
)

// The names of a list with how many verses have them, the most frequent first.
const counted = (namesOf) => {
  const found = new Map()
  for (const verse of verses.value) {
    for (const item of namesOf(verse)) {
      if (!found.has(item.key)) found.set(item.key, { ...item, count: 0 })
      found.get(item.key).count++
    }
  }
  return [...found.values()].sort((a, b) => b.count - a.count)
}
const themesOf = (verse) => {
  const passage = passageOf(verse)
  return passage ? [{ key: passage.theme, title: passage.themeName, color: passage.color }] : []
}
const mentionsOf = (type) => (verse) => {
  const found = (passageOf(verse)?.mentions || []).filter(
    (mention) =>
      mention.type === type && mention.parts.some(([from, to]) => from <= verse.verseIndex && to >= verse.verseIndex),
  )
  return [...new Map(found.map(({ key, name }) => [key, { key, title: name }])).values()]
}
const themes = computed(() => counted(themesOf))
const stories = computed(() => counted(mentionsOf("prophet")))
const calls = computed(() => counted(mentionsOf("to")))

const roots = computed(() => rootsOf(props.gate, verses.value))
// The words of a root as they stand in these verses, without the two names at the end.
const wordsOf = (root) => {
  const words = new Map()
  for (const { words: all, roots: own, names } of verses.value) {
    all.slice(0, names).forEach((word, at) => {
      if (own[at] === root) words.set(word.trim(), (words.get(word.trim()) || 0) + 1)
    })
  }
  return [...words].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([word]) => word).join(comma)
}
const rootRow = ({ root, count }) => ({ key: root, title: root, count, note: wordsOf(root) })
const echoes = computed(() => roots.value.echoes.map(rootRow))
const back = computed(() => roots.value.back.map(rootRow))

const countIn = computed(() => {
  const counts = new Map()
  for (const { sura } of verses.value) counts.set(sura, (counts.get(sura) || 0) + 1)
  return counts
})
const most = computed(() => Math.max(1, ...countIn.value.values()))
const suras = computed(() =>
  [...countIn.value]
    .map(([number, count]) => ({ key: String(number), title: `${number}. ${props.suraName(number)}`, count }))
    .sort((a, b) => b.count - a.count || a.key - b.key),
)

const near = computed(() => {
  const reversed = reversedOf(props.gate)
  return [
    ...(reversed ? [{ title: t("الترتيب معكوس"), gates: [reversed] }] : []),
    ...neighboursOf(props.gate).map(({ name, gates }) => ({ title: `${t("مع")} ${name}`, gates })),
  ].filter(({ gates }) => gates.length)
})

// ---- What is chosen, and the words that show it ----
const picks = computed(() => {
  const { thread, form, article, theme, story, call, root, sura } = query.value
  const found = []
  const add = (key, label, has, marks) => found.push({ key, label, has, marks })
  const chosen = study.value?.threads[thread - 1]
  if (chosen) {
    const places = new Map(chosen.places.split(" ").map((text) => [readPlace(text).ref, readPlace(text)]))
    add("thread", chosen.title, ({ ref }) => places.has(ref), ({ ref }, at) => at >= places.get(ref)?.from && at <= places.get(ref)?.to)
  }
  if (FORMS[form]) add("form", t(FORMS[form]), (verse) => verse.form === form)
  if (["with", "without"].includes(article)) {
    add("article", article === "with" ? t("مع ال") : t("دون ال"), (verse) => verse.article === (article === "with"))
  }
  const named = (rows, key) => rows.find((row) => row.key === key)?.title
  if (named(themes.value, theme)) add("theme", named(themes.value, theme), (verse) => themesOf(verse).some(({ key }) => key === theme))
  if (named(stories.value, story)) add("story", named(stories.value, story), (verse) => mentionsOf("prophet")(verse).some(({ key }) => key === story))
  if (named(calls.value, call)) add("call", named(calls.value, call), (verse) => mentionsOf("to")(verse).some(({ key }) => key === call))
  if (root) {
    add("root", root, (verse) => verse.roots.slice(0, verse.names).includes(root), (verse, at) => at < verse.names && verse.roots[at] === root)
  }
  if (countIn.value.has(Number(sura))) add("sura", props.suraName(Number(sura)), (verse) => String(verse.sura) === sura)
  return found
})
const ask = computed(() => study.value?.asks[query.value.ask - 1] || null)
const shownVerses = computed(() =>
  ask.value ? read(ask.value.refs.split(" ")) : verses.value.filter((verse) => picks.value.every(({ has }) => has(verse))),
)
const markOf = (verse) => {
  const marking = picks.value.filter(({ marks }) => marks)
  return marking.length ? (_, at) => marking.some(({ marks }) => marks(verse, at)) : undefined
}
const toggle = (ref, isOpen) =>
  emit("update:opened", isOpen ? [...props.opened, ref] : props.opened.filter((item) => item !== ref))

// On a narrow screen the verses stand below the lines: a choice leads to them.
const list = ref(null)
watch(
  () => [...FILTERS, "ask"].map((key) => query.value[key] || ""),
  (now, old) => {
    if (now.every((value, at) => value === old[at])) return
    if (isWide.value) list.value?.scrollTo({ top: 0 })
    else if (now.some((value, at) => value && value !== old[at])) list.value?.scrollIntoView({ block: "start", behavior: "smooth" })
  },
  { flush: "post" },
)

const isNoteOpen = ref(false)
// Back from the login: the note the reader wanted to write.
onMounted(() => {
  if (route.query.open !== "note" && store.opens !== "note") return
  store.opens = ""
  isNoteOpen.value = true
  if (route.query.open) router.replace({ query: { ...route.query, open: undefined } })
})
const store = useStore()
const notes = useNotesStore()
const note = computed(() => notes.getNoteByWord(props.gate.label)?.note)

// A click on a word opens its summary, as in the sura text.
const isWordOpen = ref(false)
const word = ref("")
const point = ref(undefined)
const onText = ({ clientX, clientY, target }) => {
  if (!target.closest(".gate-text")) return
  const found = wordAtPoint(clientX, clientY, ".gate-text")
  if (!found) return
  const { rect, range, verse: node } = found
  // After this click: an open menu takes it for a click outside, and closes.
  setTimeout(() => {
    word.value = found.word
    point.value = { rect, node }
    isWordOpen.value = true
    highlightWord(range)
  })
}
watch(isWordOpen, (isOpen) => !isOpen && highlightWord(null))
</script>

<style scoped>
.study {
  height: 100%;
  overflow-y: auto;
}
.study.wide {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.wide .columns {
  display: grid;
  grid-template-columns: minmax(300px, 380px) minmax(0, 1fr);
  flex: 1;
  min-height: 0;
}
.wide .study-lens,
.wide .study-verses {
  overflow-y: auto;
}
.wide .study-lens {
  border-inline-end: 1px solid rgba(var(--v-theme-on-surface), 0.1);
}
.wide .ways {
  position: sticky;
  top: 0;
  z-index: 2;
  background: rgb(var(--v-theme-background));
}
.bar {
  position: sticky;
  top: 0;
  z-index: 2;
  background: rgb(var(--v-theme-background));
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.1);
}
.legend > span {
  padding: 2px 8px;
}
.legend .lead {
  background: rgba(var(--v-theme-secondary), 0.13);
}
.legend .closing {
  background: rgba(var(--v-theme-primary), 0.1);
}
.legend .names {
  background: rgba(var(--v-theme-primary), 0.26);
}
/* Words of the Quran under a line: larger, right to left in both languages. */
.openings :deep(.note) {
  direction: rtl;
  font-size: 1.05rem;
}
.note {
  /* Each line in the direction of its own language. */
  unicode-bidi: plaintext;
  white-space: pre-wrap;
  white-space: pre-wrap;
  border-inline-start: 3px solid rgb(var(--v-theme-primary));
}
.ask-text {
  padding: 12px;
  border-radius: 8px;
  background: rgba(var(--v-theme-primary), 0.08);
}
.strip {
  display: flex;
  align-items: flex-end;
  gap: 1px;
  height: 44px;
  margin-bottom: 8px;
}
.strip > span {
  flex: 1;
  background: rgba(var(--v-theme-on-surface), 0.15);
}
.strip > .on {
  background: rgba(var(--v-theme-primary), 0.65);
  cursor: pointer;
}
.strip > .chosen {
  background: rgb(var(--v-theme-primary));
}
.near-gate {
  display: block;
  padding: 8px 10px;
  border-radius: 8px;
  color: inherit;
  text-decoration: none;
}
.near-gate:hover,
.near-gate:focus-visible {
  background: rgba(var(--v-theme-on-surface), 0.05);
}
.near-gate .name {
  font-size: 1.15rem;
  color: rgb(var(--v-theme-primary));
}
summary {
  padding-block: 6px;
  cursor: pointer;
}
</style>
