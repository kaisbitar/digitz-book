<!--
  The results workspace, laid out like a code editor: the words on the start
  side, the verses in the middle (the main thing), and the tools on the end
  side. On narrow screens one panel shows at a time.
-->
<template>
  <div class="workspace d-flex flex-column">
    <div v-if="compact" class="toolbar d-flex align-center ga-2 mb-1">
      <v-tabs v-model="mobilePanel" density="compact" grow class="flex-grow-1">
        <v-tab value="verses">{{ t("الآيات") }}</v-tab>
        <v-tab value="words">{{ t("الكلمات") }}</v-tab>
        <v-tab value="tools">{{ t("الأدوات") }}</v-tab>
      </v-tabs>
    </div>

    <div class="panes flex-grow-1" :style="{ gridTemplateColumns: columns }">
      <aside v-show="visible.words" class="pane column">
        <!-- The forms of the word, and what only sounds like it. -->
        <v-tabs v-model="listed" density="compact" grow class="flex-grow-0">
          <v-tab value="forms">{{ t("الصور") }} ({{ wordItems.length }})</v-tab>
          <v-tab value="sound" :disabled="family.length < 2 && !soundAlikes.length">
            {{ t("المتشابهة") }}<template v-if="family.length > 1"> ({{ family.length - 1 }})</template>
          </v-tab>
        </v-tabs>
        <v-divider />

        <div v-show="listed === 'sound'" class="tool-body pt-2">
          <div v-if="family.length > 1" class="pane-title">
            {{ t("تشابه صوتي") }}: <span class="arabic">{{ [...pairOf(searchedRoot)].join(" ") }}</span>
          </div>
          <RootFamily v-if="family.length > 1 && listed === 'sound'" :root="searchedRoot" :family="family" />
          <p v-else class="text-caption text-medium-emphasis px-3">
            {{ t("لا جذور أخرى تبدأ بحرفي هذه الكلمة.") }}
          </p>
          <!-- Only the letters are the same, often apart from each other: a list to look
               through, not a family. Each opens its own search. -->
          <details v-if="soundAlikes.length" class="group" :open="family.length < 2">
            <summary class="pane-title">{{ t("كلمات فيها هذه الحروف") }} ({{ soundAlikes.length }})</summary>
            <div class="d-flex flex-wrap ga-1 px-3 pb-2">
              <v-chip
                v-for="item in visibleSoundAlikes"
                :key="item.word"
                size="small"
                variant="tonal"
                class="arabic"
                @click="searchWord(item.word)"
              >
                {{ writtenForm(item) }} ({{ item.verses.length }})
              </v-chip>
            </div>
            <v-btn v-if="hiddenSoundAlikes" variant="text" size="small" block @click="shownSoundAlikes += SOUND_ALIKE_LIMIT">
              {{ t("المزيد ({n})", { n: hiddenSoundAlikes }) }}
            </v-btn>
          </details>
        </div>

        <div v-show="listed === 'forms'" class="tool-body">
        <div class="pane-title">{{ wordsTitle }}</div>
        <v-list density="compact" class="py-0">
          <v-list-item v-if="whole" :active="isWhole" color="primary" role="option" :aria-selected="isWhole" @click="pick(whole)">
            <v-list-item-title>{{ t("كل الصور معًا") }}</v-list-item-title>
            <template #append>
              <span class="text-caption text-medium-emphasis ms-4 beside-button">{{ whole.verses.length }}</span>
            </template>
          </v-list-item>
          <template v-for="{ key, label, items: own, all } in groups" :key="key">
            <!-- ورحمة، برحمة and رحمة: one line, that opens. -->
            <v-list-item
              v-if="all"
              :active="isGroup && key === selectedWord"
              color="primary"
              role="option"
              :aria-selected="isGroup && key === selectedWord"
              @click="pick(all)"
            >
              <v-list-item-title class="arabic">{{ label }}</v-list-item-title>
              <template #append>
                <span class="text-caption text-medium-emphasis ms-4">{{ all.verses.length }}</span>
                <v-btn
                  :icon="isOpen(key, own) ? 'mdi-chevron-up' : 'mdi-chevron-down'"
                  size="x-small"
                  variant="text"
                  :aria-label="t('صور {word}', { word: label })"
                  :aria-expanded="isOpen(key, own)"
                  @click.stop="opened[key] = !isOpen(key, own)"
                />
              </template>
            </v-list-item>
            <template v-if="!all || isOpen(key, own)">
              <v-list-item
                v-for="item in own"
                :key="item.word"
                :class="{ member: all }"
                :active="!isGroup && item.word === selectedWord"
                color="primary"
                role="option"
                :aria-selected="!isGroup && item.word === selectedWord"
                aria-keyshortcuts="Delete"
                @click="pick(item)"
                @keydown="$event.key === 'Delete' && wordItems.length > 1 && emit('hide', item)"
              >
                <v-list-item-title class="arabic">
                  {{ writtenForm(item) }}
                  <span v-if="item.group === 'exact' && item.typed !== false && !item.attached && !item.loose" class="text-caption text-no-wrap">
                    {{ t("(مطابقة)") }}
                  </span>
                </v-list-item-title>
                <template #append>
                  <span class="text-caption text-medium-emphasis ms-4">{{ item.verses.length }}</span>
                  <v-btn
                    v-if="wordItems.length > 1"
                    icon="mdi-close"
                    size="x-small"
                    variant="text"
                    class="remove"
                    tabindex="-1"
                    :aria-label="t('إخفاء {word}', { word: writtenForm(item) })"
                    @click.stop="emit('hide', item)"
                  />
                </template>
              </v-list-item>
            </template>
          </template>
        </v-list>

        <details v-if="besides.length" class="group">
          <summary class="pane-title">{{ t("عبارات أخرى تبدأ بـ «{word}»", { word: phraseWords[0] }) }} ({{ besides.length }})</summary>
          <v-list density="compact" class="py-0">
            <v-list-item v-for="item in besides" :key="item.word" :active="item.word === selectedWord" color="primary" @click="pick(item)">
              <v-list-item-title class="arabic">{{ writtenForm(item) }}</v-list-item-title>
              <template #append><span class="text-caption text-medium-emphasis ms-4">{{ item.verses.length }}</span></template>
            </v-list-item>
          </v-list>
        </details>

        <!-- Where the verses on screen stand; a sura leads to its first one. -->
        <details class="group">
          <summary class="pane-title">{{ t("سور هذه الآيات") }} ({{ suras.length }})</summary>
          <div class="d-flex flex-wrap ga-1 px-3 pb-3">
            <v-chip
              v-for="sura in suras"
              :key="sura.name"
              size="small"
              variant="tonal"
              class="arabic"
              @click="reachSura(sura.first)"
            >
              {{ sura.name }}<template v-if="sura.count > 1"> ({{ sura.count }})</template>
            </v-chip>
          </div>
        </details>
        </div>
      </aside>

      <section v-show="visible.verses" class="pane verses column">
        <VerseReader v-if="at" :at="at" @close="closeReader" />
        <!-- In a box of its own: its class would win over v-show. It stays, scrolled as it was. -->
        <div v-show="!at" class="results">
        <VersesTile
          class="h-100"
          :word="selectedWord || word"
          :name="selectedName"
          :title="isWhole ? t('كل صور {word} ({n})', { word: items.wordRoot || word, n: verses.length }) : ''"
          :highlight-words="marked"
          :attached="attached"
          :loose="loose"
          :more="more"
          @more="emit('more')"
          :verses="paginatedItems"
          :verse-count="verses.length"
          :text-to-highlight="selectedWord || word"
          :exact="exact"
          :targeted-verse-index="targetedVerseIndex"
          :handle-infinite-scroll="handleInfiniteScroll"
          @verse-selected="(verse) => emit('verseSelected', verse)"
        >
          <!-- From one form to the whole root, without leaving the verses. -->
          <template v-if="whole && !isWhole" #actions>
            <v-btn size="small" variant="tonal" color="primary" @click="pick(whole)">
              {{ isRoot ? t("كل صور الجذر ({n})", { n: whole.verses.length }) : t("كل الصور ({n})", { n: whole.verses.length }) }}
            </v-btn>
          </template>
        </VersesTile>
        </div>
      </section>

      <aside v-show="visible.tools" class="pane column">
        <v-tabs v-model="tool" density="compact" grow class="flex-grow-0">
          <v-tab value="meaning">{{ t("المعاجم") }}</v-tab>
          <v-tab value="letters">{{ t("الحروف") }}</v-tab>
          <v-tab value="assistant">{{ t("المساعد") }}</v-tab>
        </v-tabs>
        <v-divider />
        <PhraseWords v-if="tool !== 'assistant'" v-model="phraseAt" class="flex-shrink-0" :words="phraseWords" />
        <div v-show="tool === 'meaning'" class="tool-body" dir="rtl" lang="ar">
          <WordMeaning :word="meantWord" :root="root" is-part-of-phrase :is-typing="!!tarteelStore.draftId" />
        </div>
        <div v-show="tool === 'letters'" ref="lettersBody" class="tool-body pa-3" dir="rtl" lang="ar">
          <LetterMeanings :root="isMeantRoot ? meantRoot : meantWord" :is-root="isMeantRoot" />
        </div>
        <div v-show="tool === 'assistant'" class="tool-body">
          <AssistantPanel />
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { computed, provide, ref, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useDisplay } from "vuetify"
import { t } from "@/i18n"
import { useReturn } from "@/hooks/useWayBack"
import { useWordSearch } from "@/hooks/useWordSearch"
import { useStore } from "@/stores/appStore"
import { useTarteelStore } from "@/stores/TarteelStore"
import WordMeaning from "@/components/WordMeaning.vue"
import LetterMeanings from "@/components/Tarteel/LetterMeanings.vue"
import PhraseWords from "@/components/Tarteel/PhraseWords.vue"
import RootFamily from "@/components/Tarteel/RootFamily.vue"
import VersesTile from "@/components/Tarteel/VersesTile.vue"
import VerseReader from "@/components/Verse/VerseReader.vue"
import AssistantPanel from "@/components/Assistant/AssistantPanel.vue"
import { readAt } from "@/utils/verseAt"
import { ALL_FORMS, allForms } from "@/utils/allForms"
import { listedForms } from "@/utils/chosenForm"
import { formGroups, wholeGroup } from "@/utils/formGroups"
import { familyOf, pairOf } from "@/utils/rootFamily"
import { kindOf, rootOf } from "@/utils/roots"
import { writtenForm } from "@/utils/writtenForm"

const SOUND_ALIKE_LIMIT = 24

const props = defineProps({
  items: { type: Array, required: true },
  selectedWord: { type: String, default: "" },
  word: { type: String, default: "" },
  root: { type: String, default: "" },
  paginatedItems: { type: Array, default: () => [] },
  // All verses of the chosen form; paginatedItems are those loaded so far.
  verses: { type: Array, default: () => [] },
  exact: { type: Boolean, default: false },
  attached: { type: Boolean, default: false },
  more: { type: Number, default: 0 },
  loose: { type: Boolean, default: false },
  // The side panels, on a wide screen.
  showWords: { type: Boolean, default: true },
  showTools: { type: Boolean, default: true },
  // Several forms are chosen together.
  isGroup: { type: Boolean, default: false },
  // The words to mark in the verses. Without them the text itself is marked.
  marked: { type: Array, default: null },
  targetedVerseIndex: { type: [String, Number], default: 0 },
  handleInfiniteScroll: { type: Function, default: () => {} },
})

const emit = defineEmits(["more", "select", "hide", "reach", "verseSelected"])

const { smAndDown } = useDisplay()
const compact = computed(() => smAndDown.value)
const mobilePanel = ref("verses")
// "forms" or "sound".
const listed = ref("forms")
// The tool in use stays for the next word, too: whoever studies the letters goes on.
const store = useStore()
const tarteelStore = useTarteelStore()
const { searchWord } = useWordSearch()
const TOOLS = ["meaning", "letters", "assistant"]
const tool = computed({
  get: () => (TOOLS.includes(store.getPanels.tool) ? store.getPanels.tool : TOOLS[0]),
  set: (name) => store.updatePreferences({ panels: { ...store.getPanels, tool: name } }),
})
// A verse of an answer opens in the middle, in place of the results. Closing it, or Back,
// brings them again as they were.
const route = useRoute()
const router = useRouter()
provide("opensBeside", true)
const at = computed(() => readAt(route.query.at))
const withoutReader = () => ({ query: { ...route.query, at: undefined } })
const closeReader = () => {
  if (compact.value) mobilePanel.value = "tools"
  // Back to the entry before, if that is the page without the text; else in its place.
  const back = window.history.state?.back
  if (back && router.resolve(back).fullPath === router.resolve(withoutReader()).fullPath) router.back()
  else router.replace(withoutReader())
}
// On a narrow screen the middle must come forward for it, and the answer again after it.
// Not when a word was picked: then its verses are what comes next.
let isPicking = false
watch(at, (now, before) => {
  const next = now || isPicking ? "verses" : "tools"
  isPicking = false
  if (compact.value && !!now !== !!before) setTimeout(() => (mobilePanel.value = next))
})

// Back from a verse or from another word: the same lists open.
useReturn("results", {
  page: "tarteel",
  state: { mobilePanel, listed },
  fresh: () => {
    mobilePanel.value = "verses"
    listed.value = "forms"
  },
})

const visible = computed(() =>
  compact.value
    ? {
        words: mobilePanel.value === "words",
        verses: mobilePanel.value === "verses",
        tools: mobilePanel.value === "tools",
      }
    : { words: props.showWords, verses: true, tools: props.showTools },
)
const columns = computed(() => {
  if (compact.value) return "minmax(0, 1fr)"
  return [
    props.showWords && "minmax(180px, 250px)",
    "minmax(0, 1fr)",
    props.showTools && "minmax(250px, 340px)",
  ]
    .filter(Boolean)
    .join(" ")
})

// On a narrow screen a picked word takes you straight to its verses.
const pick = async (item) => {
  mobilePanel.value = "verses"
  // A step of its own: Back leads to the open verse again.
  isPicking = !!at.value
  if (at.value) await router.push(withoutReader())
  emit("select", item)
}

const shownSoundAlikes = ref(SOUND_ALIKE_LIMIT)
// Lines the reader opened or closed; else a line is open while one of its forms is shown.
const opened = ref({})
const isOpen = (key, own) =>
  opened.value[key] ?? (!props.isGroup && own.some(({ word }) => word === props.selectedWord))
// A phrase has several words: the reader chooses whose meaning and letters to see.
const phraseWords = computed(() => props.word.trim().split(/\s+/).filter(Boolean))
const firstWithRoot = () => Math.max(0, phraseWords.value.findIndex((word) => rootOf(word) && !kindOf(rootOf(word))))
const phraseAt = ref(firstWithRoot())
const meantWord = computed(() => phraseWords.value[phraseAt.value] || phraseWords.value[0] || "")
const meantRoot = computed(() => (phraseWords.value.length === 1 && props.root) || rootOf(meantWord.value) || "")
const isMeantRoot = computed(() => !!meantRoot.value && !kindOf(meantRoot.value))
// Another word starts from the top: there its letters stand together.
const lettersBody = ref(null)
watch([meantWord, meantRoot], () => lettersBody.value?.scrollTo(0, 0), { flush: "post" })

watch(
  () => props.items.word,
  () => {
    shownSoundAlikes.value = SOUND_ALIKE_LIMIT
    opened.value = {}
    phraseAt.value = firstWithRoot()
  },
)

// Exact matches first, then root derivatives.
// Beside a phrase: what only begins with the same word is no form of it.
const isPhrase = computed(() => /\s/.test(props.word.trim()))
const wordItems = computed(() => listedForms(props.items).filter(({ group }) => !isPhrase.value || group !== "attached"))
const besides = computed(() => (isPhrase.value ? listedForms(props.items).filter(({ group }) => group === "attached") : []))
const groups = computed(() =>
  formGroups(wordItems.value, props.items.wordRoot || "").map((group) => ({
    ...group,
    label: writtenForm(group.items.find(({ word }) => word === group.key)),
    all: group.items.length > 1 ? wholeGroup(group) : null,
  })),
)
// All forms of the root as one choice. Phrases have no root.
const whole = computed(() => (props.items.wordRoot ? allForms(wordItems.value) : null))
const isWhole = computed(() => props.selectedWord === ALL_FORMS)
const selectedItem = computed(() => props.items.find(({ word }) => word === props.selectedWord))
const selectedName = computed(() => (selectedItem.value ? writtenForm(selectedItem.value) : props.selectedWord))
const soundAlikes = computed(() =>
  props.items.filter(({ group }) => group === "other").sort((a, b) => b.verses.length - a.verses.length),
)
const searchedRoot = computed(() => props.items.wordRoot || props.root)
const family = computed(() => familyOf(searchedRoot.value))
const visibleSoundAlikes = computed(() => soundAlikes.value.slice(0, shownSoundAlikes.value))
const hiddenSoundAlikes = computed(
  () => soundAlikes.value.length - visibleSoundAlikes.value.length,
)

// A name or a particle has forms too, but it is not a root.
const isRoot = computed(() => !kindOf(props.items.wordRoot))
const wordsTitle = computed(() => {
  const root = props.items.wordRoot
  if (!root) return t("الكلمات")
  return isRoot.value ? t("مشتقات الجذر {root}", { root }) : t("صور الكلمة")
})

// The suras of the verses on screen, in the order of the Quran.
const suras = computed(() => {
  const found = new Map()
  for (const verse of props.verses) {
    const name = verse.fileName.replace(/[0-9]/g, "")
    if (!found.has(name)) found.set(name, { name, first: verse, count: 0 })
    found.get(name).count++
  }
  return [...found.values()]
})
const reachSura = async (verse) => {
  mobilePanel.value = "verses"
  isPicking = !!at.value
  if (at.value) await router.push(withoutReader())
  emit("reach", verse)
}
</script>

<style scoped>
.workspace {
  height: 100%;
  min-height: 0;
}
.panes {
  display: grid;
  grid-template-rows: minmax(0, 1fr);
  gap: 8px;
  min-height: 0;
}
.pane {
  min-height: 0;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.1);
  border-radius: 6px;
}
.column {
  display: flex;
  flex-direction: column;
}
.verses {
  border: 0;
}
.results {
  flex: 1;
  min-height: 0;
}
.pane-title {
  padding: 8px 12px;
  font-size: 0.8rem;
  font-weight: 700;
  opacity: 0.7;
}
/* A phrase takes the lines it needs; a word is not cut in two. */
.pane .v-list-item-title {
  white-space: normal;
  hyphens: manual;
}
.member {
  padding-inline-start: 28px !important;
}
.group {
  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.1);
}
summary {
  cursor: pointer;
}
.column :deep(.v-tab) {
  min-width: 0;
  padding-inline: 8px;
}
.tool-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}
/* The button تزكية stands over this corner: the last line can be scrolled above it. */
.tool-body::after {
  content: "";
  display: block;
  height: 44px;
}
/* The words come from the Quran: keep them right to left in both languages. */
.arabic {
  direction: rtl;
  unicode-bidi: isolate;
}
/* In line with the counts of the forms, which have a button after them. */
.beside-button {
  margin-inline-end: 32px;
}
/* Shown for the line in hand only: one on every line is much to look past. */
.remove {
  opacity: 0;
}
/* Without a mouse nothing hovers: a button that takes the tap must be seen. */
@media (hover: none) {
  .remove {
    opacity: 0.45;
  }
}
.v-list-item:hover .remove,
.v-list-item--active .remove,
.remove:focus-visible {
  opacity: 0.6;
}
.remove:hover {
  opacity: 1;
}
</style>
