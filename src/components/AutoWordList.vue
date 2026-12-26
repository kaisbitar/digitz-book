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
          <v-tab value="sound" :disabled="!soundCount">{{ t("المتشابهة") }} ({{ soundCount }})</v-tab>
        </v-tabs>
        <v-divider />

        <div v-show="listed === 'sound'" class="tool-body pt-2">
          <div v-if="family.length > 1" class="pane-title">
            {{ t("تشابه صوتي") }}: <span class="arabic">{{ [...pairOf(searchedRoot)].join(" ") }}</span>
          </div>
          <RootFamily v-if="family.length > 1 && listed === 'sound'" :root="searchedRoot" :family="family" />
          <span v-else-if="family.length < 2 && !soundAlikes.length" class="text-caption text-medium-emphasis px-3">
            {{ t("لا توجد كلمات مشابهة صوتيًا") }}
          </span>
          <div v-if="soundAlikes.length" class="text-caption text-medium-emphasis px-3 pb-1">
            {{ t("كلمات فيها الحروف نفسها") }}
          </div>
          <div class="d-flex flex-wrap ga-1 px-3 pb-2">
            <v-chip
              v-for="item in visibleSoundAlikes"
              :key="item.word"
              size="small"
              variant="tonal"
              class="arabic"
              @click="pick(item)"
            >
              {{ item.word }} ({{ item.verses.length }})
            </v-chip>
          </div>
          <v-btn
            v-if="hiddenSoundAlikes"
            variant="text"
            size="small"
            block
            @click="showAllSoundAlikes = true"
          >
            {{ t("عرض الباقي ({n})", { n: hiddenSoundAlikes }) }}
          </v-btn>
        </div>

        <div v-show="listed === 'forms'" class="tool-body">
        <div class="pane-title">{{ wordsTitle }}</div>
        <v-list density="compact" class="py-0">
          <v-list-item v-if="whole" :active="isWhole" color="primary" @click="pick(whole)">
            <v-list-item-title>{{ t("كل الصور معًا") }}</v-list-item-title>
            <template #append>
              <span class="text-caption text-medium-emphasis ms-4 beside-button">{{ whole.verses.length }}</span>
            </template>
          </v-list-item>
          <template v-for="{ key, items: own, all } in groups" :key="key">
            <!-- ورحمة، برحمة and رحمة: one line, that opens. -->
            <v-list-item
              v-if="all"
              :active="isGroup && key === selectedWord"
              color="primary"
              @click="pick(all)"
            >
              <v-list-item-title class="arabic">{{ key }}</v-list-item-title>
              <template #append>
                <span class="text-caption text-medium-emphasis ms-4">{{ all.verses.length }}</span>
                <v-btn
                  :icon="isOpen(key, own) ? 'mdi-chevron-up' : 'mdi-chevron-down'"
                  size="x-small"
                  variant="text"
                  :aria-label="t('صور {word}', { word: key })"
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
                @click="pick(item)"
              >
                <v-list-item-title class="arabic">
                  {{ item.word }}
                  <span v-if="item.group === 'exact' && !item.attached && !item.loose" class="text-caption">
                    {{ t("(مطابقة)") }}
                  </span>
                </v-list-item-title>
                <template #append>
                  <span class="text-caption text-medium-emphasis ms-4">{{ item.verses.length }}</span>
                  <v-btn
                    icon="mdi-close"
                    size="x-small"
                    variant="text"
                    class="remove"
                    :aria-label="t('إخفاء الكلمة')"
                    @click.stop="removeItem(item)"
                  />
                </template>
              </v-list-item>
            </template>
          </template>
        </v-list>

        <details class="group">
          <summary class="pane-title">{{ t("السور") }} ({{ suras.length }})</summary>
          <div class="d-flex flex-wrap ga-1 px-3 pb-3">
            <v-chip v-for="sura in suras" :key="sura" size="small" color="secondary">
              {{ sura }}
            </v-chip>
          </div>
        </details>
        </div>
      </aside>

      <section v-show="visible.verses" class="pane verses column">
        <VersesTile
          class="flex-grow-1"
          :word="selectedWord || word"
          :title="isWhole ? t('كل صور {word} ({n})', { word: items.wordRoot || word, n: verseCount }) : ''"
          :highlight-words="isWhole ? forms : marked"
          :attached="attached"
          :loose="loose"
          :more="more"
          @more="emit('more')"
          :verses="paginatedItems"
          :verse-count="verseCount"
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
      </section>

      <aside v-show="visible.tools" class="pane column">
        <v-tabs v-model="tool" density="compact" grow class="flex-grow-0">
          <v-tab value="meaning">{{ t("المعاجم") }}</v-tab>
          <v-tab value="letters">{{ t("الحروف") }}</v-tab>
          <v-tab value="assistant">{{ t("المساعد") }}</v-tab>
        </v-tabs>
        <v-divider />
        <div v-show="tool === 'meaning'" class="tool-body">
          <div v-if="meaningHeader.label" class="d-flex align-center px-3 pt-2">
            <span class="arabic text-subtitle-1">{{ meaningHeader.label }}</span>
            <v-btn
              v-if="meaningHeader.hasNext"
              size="x-small"
              variant="tonal"
              class="ms-auto"
              @click="meaning.nextWord()"
            >
              {{ t("التالي") }}
            </v-btn>
          </div>
          <div dir="rtl" lang="ar">
            <WordMeaning
              ref="meaning"
              :word="word"
              :root="root"
              :isWordMeaningOpen="true"
              :show-header="false"
              @header="meaningHeader = $event"
            />
          </div>
        </div>
        <div v-show="tool === 'letters'" class="tool-body pa-2" dir="rtl" lang="ar">
          <LetterMeanings :root="root || word" />
        </div>
        <div v-show="tool === 'assistant'" class="tool-body">
          <AssistantPanel :word="(!isWhole && selectedWord) || word" />
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue"
import { useDisplay } from "vuetify"
import { t } from "@/i18n"
import WordMeaning from "@/components/WordMeaning.vue"
import LetterMeanings from "@/components/Tarteel/LetterMeanings.vue"
import RootFamily from "@/components/Tarteel/RootFamily.vue"
import VersesTile from "@/components/Tarteel/VersesTile.vue"
import AssistantPanel from "@/components/Assistant/AssistantPanel.vue"
import { ALL_FORMS, allForms } from "@/utils/allForms"
import { formGroups, wholeGroup } from "@/utils/formGroups"
import { familyOf, pairOf } from "@/utils/rootFamily"
import { kindOf } from "@/utils/roots"

const SOUND_ALIKE_LIMIT = 24

const props = defineProps({
  items: { type: Array, required: true },
  selectedWord: { type: String, default: "" },
  word: { type: String, default: "" },
  root: { type: String, default: "" },
  paginatedItems: { type: Array, default: () => [] },
  verseCount: { type: Number, default: 0 },
  exact: { type: Boolean, default: false },
  attached: { type: Boolean, default: false },
  more: { type: Number, default: 0 },
  loose: { type: Boolean, default: false },
  // The side panels, on a wide screen.
  showWords: { type: Boolean, default: true },
  showTools: { type: Boolean, default: true },
  // Several forms are chosen together.
  isGroup: { type: Boolean, default: false },
  marked: { type: Array, default: null },
  targetedVerseIndex: { type: [String, Number], default: 0 },
  handleInfiniteScroll: { type: Function, default: () => {} },
})

const emit = defineEmits(["more", "select", "update:currentWordsList", "verseSelected"])

const { smAndDown } = useDisplay()
const compact = computed(() => smAndDown.value)
const mobilePanel = ref("verses")
// "forms" or "sound".
const listed = ref("forms")
const tool = ref("meaning")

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
const pick = (item) => {
  mobilePanel.value = "verses"
  emit("select", item)
}

const showAllSoundAlikes = ref(false)
// Lines the reader opened or closed; else a line is open while one of its forms is shown.
const opened = ref({})
const isOpen = (key, own) =>
  opened.value[key] ?? (!props.isGroup && own.some(({ word }) => word === props.selectedWord))
const meaning = ref(null)
const meaningHeader = ref({ label: "", hasNext: false })

watch(
  () => props.items.word,
  () => {
    showAllSoundAlikes.value = false
    opened.value = {}
    listed.value = "forms"
  },
)

const removeItem = (item) => {
  const next = props.items.filter((word) => word.word !== item.word)
  next.wordRoot = props.items.wordRoot
  next.word = props.items.word
  emit("update:currentWordsList", next)
}

const groupItems = (group) =>
  props.items.filter((item) => (item.group || "exact") === group)

// Exact matches first, then root derivatives.
const wordItems = computed(() => ["exact", "root", "attached"].flatMap(groupItems))
const groups = computed(() =>
  formGroups(wordItems.value, props.items.wordRoot || "").map((group) => ({
    ...group,
    all: group.items.length > 1 ? wholeGroup(group) : null,
  })),
)
// All forms of the root as one choice. Phrases have no root.
const whole = computed(() => (props.items.wordRoot ? allForms(wordItems.value) : null))
const isWhole = computed(() => props.selectedWord === ALL_FORMS)
const forms = computed(() => wordItems.value.map(({ word }) => word))
const soundAlikes = computed(() => groupItems("other"))
const searchedRoot = computed(() => props.items.wordRoot || props.root)
const family = computed(() => familyOf(searchedRoot.value))
// The other roots of the family, and the words with the same letters.
const soundCount = computed(() => Math.max(family.value.length - 1, 0) + soundAlikes.value.length)
const visibleSoundAlikes = computed(() =>
  showAllSoundAlikes.value
    ? soundAlikes.value
    : soundAlikes.value.slice(0, SOUND_ALIKE_LIMIT),
)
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

// Suras that contain any of the derived words
const suras = computed(() =>
  [...new Set(props.items.flatMap((item) => item.suras || []))].sort(),
)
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
.pane-title {
  padding: 8px 12px;
  font-size: 0.8rem;
  font-weight: 700;
  opacity: 0.7;
}
/* A phrase takes the lines it needs. */
.pane .v-list-item-title {
  white-space: normal;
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
