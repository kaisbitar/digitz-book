<template>
  <div
    class="sura-text-container sura-board-overflow scrolling-container pa-2 pb-9 mx-auto bg-surface"
    :class="{ 'reading-mode': isReading }"
    variant="text"
    rounded
  >
    <div
      v-if="isReading"
      class="reading-title d-flex align-center ga-2 bg-surface"
    >
      <SuraHeader class="flex-grow-1" hideControls />
      <v-btn
        icon="mdi-fullscreen-exit"
        variant="tonal"
        size="small"
        @click="isReading = false"
      />
    </div>
    <div class="reading-row" dir="rtl">
      <div v-if="!isReading" class="reading-tools">
        <v-btn
          class="reading-toggle"
          icon="mdi-fullscreen"
          variant="tonal"
          size="small"
          @click="isReading = true"
        />
        <SuraContexts
          v-if="passages.length"
          class="context-tools"
          :passages="passages"
          :shown="showContextColors"
          @update:shown="store.setShowContextColors($event)"
          @go-to-verse="goToVerse"
          @follow="followThread"
          @quran="isQuranOpen = true"
        />
      </div>
      <div class="reading-column">
        <SuraContextMargin
          v-if="showContextColors && store.getShowContextMarks"
          :passages="passages"
          :thread="thread"
          :container="verseContainer"
          @follow="followThread"
        />
        <div class="mt-4 mb-7 text-center">بسم الله الرحمن الرحيم</div>

        <div
          ref="verseContainer"
          dir="rtl"
          lang="ar"
          class="verse-container"
          :style="strengthStyle"
        >
          <span
            v-for="(verse, index) in versesBasics"
            :key="index"
            class="verse-hit"
            :class="{
              'active-verse-text': isTargetedVerse(index),
              'dimmed-verse': !isTargetedVerse(index),
              'verse-context': passageFor(index),
              'verse-context-open': isOpenPassage(index),
            }"
            :style="passageStyle(index)"
            @click="setTargetedVerse(verse.verseText, index + 1)"
          >
            <v-badge
              :content="`${index + 1}`"
              color="count-key-item"
              offset-x="5"
              offset-y="0"
              inline
            ></v-badge>
            <span :id="`v${index + 1}`" class="verse-content">
              <span
                v-if="inputText"
                v-html="highlight(verse.verseText, inputText)"
              />
              <span v-else>{{ verse.verseText }}</span>
            </span>
            <v-tooltip
              v-if="passageFor(index)"
              activator="parent"
              location="top"
              max-width="360"
              scroll-strategy="close"
              :open-delay="250"
              :open-on-click="platform.touch"
              :model-value="openTip === index"
              @update:model-value="setOpenTip(index, $event)"
            >
              <span class="font-weight-bold">{{ passageFor(index).title }}</span>
            </v-tooltip>
          </span>
        </div>

        <div class="mt-7 text-center">{{ t('صدق الله العظيم') }}</div>
      </div>
    </div>
    <SuraThreadBar
      v-if="thread && showContextColors && passages.length"
      :passages="passages"
      :thread="thread"
      @go-to-verse="goToVerse"
      @quran="isQuranOpen = true"
      @close="store.setContextThread(null)"
    />
    <SuraContextsQuran v-model="isQuranOpen" />
  </div>
</template>

<script setup>
import { t } from "@/i18n"
import { ref, shallowRef, computed, watch, onMounted, nextTick, onUnmounted } from "vue"
import { useStore } from "@/stores/appStore"
import { useInputFiltering } from "@/mixins/inputFiltering"
import { useWindow } from "@/mixins/window"
import { useDataStore } from "@/stores/dataStore"
import {
  loadContextRows,
  buildPassages,
  STRENGTH,
} from "@/assets/suraContexts"
import { loadMentions, threadMentions } from "@/assets/contextMentions"
import SuraContextMargin from "@/components/Sura/SuraContextMargin.vue"
import SuraContextsQuran from "@/components/Sura/SuraContextsQuran.vue"
import SuraThreadBar from "@/components/Sura/SuraThreadBar.vue"
import { useDisplay } from "vuetify"

const { scrollToActiveItem } = useWindow()
const { search, highlight } = useInputFiltering()
const { platform } = useDisplay()
const store = useStore()
const dataStore = useDataStore()

const props = defineProps(["inputText", "versesBasics"])
const emit = defineEmits(["verseSelected"])

const target = computed(() => store.getTarget)
const isTargetedVerse = computed(
  () => (index) => index + 1 === parseInt(target.value.verseIndex),
)

// Contexts (السياقات): the text keeps its original flow; a passage only adds a
// background colour. Content and rules: suraContexts.js and AGENTS.md.
const openTip = ref(null)
const showContextColors = computed(() => store.getShowContextColors)
const suraNumber = computed(() => parseInt(target.value?.suraNumber))
const contextRows = shallowRef([])
const mentions = shallowRef([])
const passages = computed(() =>
  buildPassages(contextRows.value, props.versesBasics.length, mentions.value),
)
watch(
  suraNumber,
  async (number) => {
    contextRows.value = []
    const [rows, allMentions] = await Promise.all([loadContextRows(number), loadMentions()])
    if (number !== suraNumber.value) return
    mentions.value = allMentions[number] || []
    contextRows.value = rows
  },
  { immediate: true },
)
const passageByVerse = computed(() => {
  const map = new Map()
  for (const passage of passages.value) {
    for (let verse = passage.from; verse <= passage.to; verse++) {
      map.set(verse, passage)
    }
  }
  return map
})
const passageFor = (index) =>
  showContextColors.value ? passageByVerse.value.get(index + 1) || null : null

// Threads: following a prophet or an addressee through the sura. The colours
// stay; the margin and the bar show where the thread runs.
const thread = computed(() => store.getContextThread)
const verseContainer = ref(null)
const isQuranOpen = ref(false)
const followThread = (next) => {
  store.setContextThread(next)
  const [first] = passages.value.flatMap((passage) => threadMentions(passage, next))
  if (first) goToVerse(first.from)
}
const passageStyle = (index) => {
  const passage = passageFor(index)
  if (!passage) return null
  return {
    "--context-rgb": passage.rgb,
    "--context-max-light": passage.ceiling.light,
    "--context-max-dark": passage.ceiling.dark,
  }
}
const strengthStyle = {
  "--context-light": STRENGTH.light,
  "--context-dark": STRENGTH.dark,
}
const isOpenPassage = (index) => {
  if (openTip.value === null) return false
  const passage = passageFor(index)
  return !!passage && passage === passageFor(openTip.value)
}
const setOpenTip = (index, isOpen) => {
  if (isOpen) {
    openTip.value = index
    return
  }
  if (openTip.value === index) openTip.value = null
}
const goToVerse = (verse) => {
  document
    .getElementById(`v${verse}`)
    ?.scrollIntoView({ block: "center", behavior: "smooth" })
}

const isReading = ref(false)

const handleKeyNavigation = (event) => {
  if (event.key === "Escape" && isReading.value) {
    isReading.value = false
    return
  }
  if (!target.value.verseIndex) return
  if (!["ArrowUp", "ArrowDown", "Enter"].includes(event.key)) return

  if (event.key === "Enter") {
    store.setActiveSuraTab("versesTab")
    return
  }

  const currentIndex = target.value.verseIndex - 1
  const newIndex =
    event.key === "ArrowUp"
      ? Math.max(0, currentIndex - 1)
      : Math.min(props.versesBasics.length - 1, currentIndex + 1)

  setTargetedVerse(props.versesBasics[newIndex].verseText, newIndex + 1)
}

onMounted(async () => {
  scrollToActiveItem(".active-verse-text", ".sura-text-container")
  await nextTick()
  window.addEventListener("keydown", handleKeyNavigation)
})

onUnmounted(() => {
  window.removeEventListener("keydown", handleKeyNavigation)
})

const setTargetedVerse = (verse, index) => {
  const verseNumberToQuran = dataStore.oneQuranFile.find(
    (verse) =>
      verse.fileName === target.value.fileName &&
      verse.verseIndex === parseInt(target.value.verseIndex),
  ).verseNumberToQuran

  const isSameVerse = target.value.verseIndex === index

  store.setTarget({
    ...store.getTarget,
    verseIndex: index,
    verseText: verse,
    verseNumberToQuran,
  })

  if (isSameVerse) {
    emit("verseSelected", props.versesBasics[index - 1])
    return
  }
}

// onMounted(async () => {
//   scrollToActiveItem(".active-verse-text", ".sura-text-container")
//   await nextTick()
// })
</script>

<style lang="scss" scoped>
@import "@/styles/variables.scss";

.sura-text-container {
  font-size: 1.2rem;
  line-height: 1.8;
  overflow-y: auto;
  max-width: 720px;
  padding: 0 24px 36px !important;
}

@media (max-width: 600px) {
  .sura-text-container {
    padding-left: 16px !important;
    padding-right: 16px !important;
    padding-bottom: 36px !important;
  }
}

.reading-row {
  display: flex;
  align-items: flex-start;
}

.reading-column {
  order: 1;
  flex: 1;
  position: relative;
}

.reading-tools {
  order: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 40px;
  position: sticky;
  top: 58px;
  z-index: 2;
  margin-inline-start: 8px;
}

@media (max-width: 600px) {
  .reading-row {
    display: block;
  }

  /* Both tools share the basmala line. Only fullscreen follows the scroll. */
  .reading-tools {
    display: contents;
  }

  .reading-toggle {
    float: left;
    position: sticky;
    top: 8px;
    z-index: 2;
  }

  .context-tools {
    float: left;
    /* Above the positioned text column, so the buttons stay clickable. */
    position: relative;
    z-index: 2;
    flex-direction: row !important;
    margin-inline-end: 8px;
  }
}

.reading-title {
  position: sticky;
  top: 0;
  z-index: 3;
  padding: 12px 8px;
}

.reading-mode .reading-column {
  max-width: 640px;
  margin-inline: auto;
}

.sura-text-container.reading-mode {
  position: fixed;
  inset: 0;
  z-index: 2400;
  max-width: none;
  height: 100vh !important;
  margin: 0;
  padding-left: 24px !important;
  padding-right: 24px !important;
}

.verse-container {
  --context-fill: 0.345em;
  text-align: justify;
  text-justify: inter-word;
}

.verse-hit {
  cursor: pointer;
}

.verse-content {
  display: inline;
}

.dimmed-verse {
  opacity: 0.8;
  padding: 12px 0px 12px 0px;
}

.active-verse-text {
  // padding: 2px 4px;
  background-color: rgb(var(--v-theme-active-row)) !important;
  border-radius: 4px;
  padding: 8px 0px 8px 0px;
}

/* Background only. No inline padding, so lines wrap exactly as without colour.
   The block padding fills the line height without overlapping the next line.
   One strength, the strongest; each colour has a ceiling
   that keeps the text readable (suraContexts.js). */
.verse-context {
  --context-boost: 0;
  background-color: rgba(
    var(--context-rgb),
    min(calc(var(--context-light) + var(--context-boost)), var(--context-max-light))
  ) !important;
  border-radius: 0;
  padding-block: var(--context-fill);
  transition: background-color 0.15s ease;
}

.v-theme--dark .verse-context {
  background-color: rgba(
    var(--context-rgb),
    min(calc(var(--context-dark) + var(--context-boost)), var(--context-max-dark))
  ) !important;
}

.verse-context-open {
  --context-boost: 0.1;
}

.active-verse-text.verse-context {
  --context-boost: 0.22;
}
</style>
