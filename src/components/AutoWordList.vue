<!--
  The results workspace, laid out like a code editor: the words on the start
  side, the verses in the middle (the main thing), and the tools on the end
  side. On narrow screens one panel shows at a time.
-->
<template>
  <div class="workspace d-flex flex-column">
    <div class="toolbar d-flex align-center ga-2 mb-1">
      <v-tabs
        v-if="compact"
        v-model="mobilePanel"
        density="compact"
        grow
        class="flex-grow-1"
      >
        <v-tab value="verses">{{ t("الآيات") }}</v-tab>
        <v-tab value="words">{{ t("الكلمات") }}</v-tab>
        <v-tab value="tools">{{ t("الأدوات") }}</v-tab>
      </v-tabs>
      <template v-else>
        <v-btn
          size="small"
          :variant="showWords ? 'tonal' : 'text'"
          prepend-icon="mdi-format-list-bulleted"
          :aria-pressed="showWords"
          @click="showWords = !showWords"
        >
          {{ t("الكلمات") }}
        </v-btn>
        <v-spacer />
        <v-btn
          size="small"
          :variant="showTools ? 'tonal' : 'text'"
          prepend-icon="mdi-book-alphabet"
          :aria-pressed="showTools"
          @click="showTools = !showTools"
        >
          {{ t("الأدوات") }}
        </v-btn>
      </template>
    </div>

    <div class="panes flex-grow-1" :style="{ gridTemplateColumns: columns }">
      <aside v-show="visible.words" class="pane overflow-y-auto">
        <div class="pane-title">{{ wordsTitle }} ({{ wordItems.length }})</div>
        <v-list density="compact" class="py-0">
          <v-list-item
            v-for="item in wordItems"
            :key="item.word"
            :active="item.word === selectedWord"
            color="primary"
            @click="pick(item)"
          >
            <v-list-item-title class="arabic">
              {{ item.word }}
              <span v-if="item.group === 'exact'" class="text-caption">
                {{ t("(مطابقة)") }}
              </span>
            </v-list-item-title>
            <template #append>
              <span class="text-caption text-medium-emphasis ms-4">
                {{ item.verses.length }}
              </span>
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
        </v-list>

        <details class="group">
          <summary class="pane-title">
            {{ t("تشابه صوتي") }} ({{ soundAlikes.length }})
          </summary>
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
            <span v-if="!soundAlikes.length" class="text-caption text-medium-emphasis">
              {{ t("لا توجد كلمات مشابهة صوتيًا") }}
            </span>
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
        </details>

        <details class="group">
          <summary class="pane-title">{{ t("السور") }} ({{ suras.length }})</summary>
          <div class="d-flex flex-wrap ga-1 px-3 pb-3">
            <v-chip v-for="sura in suras" :key="sura" size="small" color="secondary">
              {{ sura }}
            </v-chip>
          </div>
        </details>
      </aside>

      <main v-show="visible.verses" class="pane verses column">
        <VersesTile
          class="flex-grow-1"
          :word="selectedWord || word"
          :verses="paginatedItems"
          :verse-count="verseCount"
          :text-to-highlight="selectedWord || word"
          :exact="exact"
          :targeted-verse-index="targetedVerseIndex"
          :handle-infinite-scroll="handleInfiniteScroll"
          @verse-selected="(verse) => emit('verseSelected', verse)"
        />
      </main>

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
          <AssistantPanel :word="selectedWord || word" />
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
import VersesTile from "@/components/Tarteel/VersesTile.vue"
import AssistantPanel from "@/components/Assistant/AssistantPanel.vue"

const SOUND_ALIKE_LIMIT = 100

const props = defineProps({
  items: { type: Array, required: true },
  selectedWord: { type: String, default: "" },
  word: { type: String, default: "" },
  root: { type: String, default: "" },
  paginatedItems: { type: Array, default: () => [] },
  verseCount: { type: Number, default: 0 },
  exact: { type: Boolean, default: false },
  targetedVerseIndex: { type: [String, Number], default: 0 },
  handleInfiniteScroll: { type: Function, default: () => {} },
})

const emit = defineEmits(["select", "update:currentWordsList", "verseSelected"])

const { smAndDown } = useDisplay()
const compact = computed(() => smAndDown.value)
const mobilePanel = ref("verses")
const showWords = ref(true)
const showTools = ref(true)
const tool = ref("meaning")

const visible = computed(() =>
  compact.value
    ? {
        words: mobilePanel.value === "words",
        verses: mobilePanel.value === "verses",
        tools: mobilePanel.value === "tools",
      }
    : { words: showWords.value, verses: true, tools: showTools.value },
)
const columns = computed(() => {
  if (compact.value) return "minmax(0, 1fr)"
  return [
    showWords.value && "minmax(180px, 250px)",
    "minmax(0, 1fr)",
    showTools.value && "minmax(250px, 340px)",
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
const meaning = ref(null)
const meaningHeader = ref({ label: "", hasNext: false })

watch(
  () => props.items.word,
  () => {
    showAllSoundAlikes.value = false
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
const soundAlikes = computed(() => groupItems("other"))
const visibleSoundAlikes = computed(() =>
  showAllSoundAlikes.value
    ? soundAlikes.value
    : soundAlikes.value.slice(0, SOUND_ALIKE_LIMIT),
)
const hiddenSoundAlikes = computed(
  () => soundAlikes.value.length - visibleSoundAlikes.value.length,
)

const wordsTitle = computed(() => {
  const root = props.items.wordRoot
  return root ? t("مشتقات الجذر {root}", { root }) : t("الكلمات")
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
.group {
  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.1);
}
summary {
  cursor: pointer;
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
.remove {
  opacity: 0.45;
}
.remove:hover,
.remove:focus-visible {
  opacity: 1;
}
</style>
