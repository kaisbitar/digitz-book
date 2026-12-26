<template>
  <div
    class="sura-text-container sura-board-overflow scrolling-container pa-2 pb-9 mx-auto bg-surface"
    tabindex="-1"
    :class="{ 'reading-mode': isReadingShown }"
    @scroll.passive="onScroll"
    @wheel.passive="letGo"
    @touchmove.passive="letGo"
    @pointerdown.passive="letGo"
  >
    <div
      v-if="isReadingShown"
      class="reading-title d-flex align-center ga-2 bg-surface"
    >
      <SuraHeader class="flex-grow-1" hideControls />
      <v-btn
        icon="mdi-fullscreen-exit"
        :aria-label="t('إنهاء ملء الشاشة')"
        variant="tonal"
        size="small"
        @click="isReading = false"
      />
    </div>
    <div class="reading-row" dir="rtl">
      <div v-if="!isReadingShown" class="reading-tools">
        <v-btn
          class="reading-toggle"
          icon="mdi-fullscreen"
          :aria-label="t('ملء الشاشة')"
          variant="tonal"
          size="small"
          @click="isReading = true"
        />
        <SuraContexts
          v-if="passages.length"
          ref="contexts"
          class="context-tools"
          :passages="passages"
          :sura="suraNumber"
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
          @pointermove.passive="hasPointed = true"
          @contextmenu="onWordMenu"
          @dblclick="onDoubleClick"
          @touchstart.passive="onTouchStart"
          @touchmove.passive="cancelLongPress"
          @touchend="onTouchEnd"
          @touchcancel="cancelLongPress"
        >
          <div v-for="block in shownBlocks" :key="block.name" v-memo="blockMemo(block)">
            <div v-if="store.isWholeQuran" class="sura-name">{{ suraTitle(block.name) }}</div>
            <span
              v-for="{ verse, index } in block.verses"
              :key="index"
              v-memo="[
                verse,
                inputText,
                isTargetedVerse(index),
                passageFor(index),
                isOpenPassage(index),
                openTip === index,
                !!passageFor(index) && (isWordMenuOpen || isVerseOpen),
                isPicked(index),
              ]"
              class="verse-hit"
              :class="{
                'active-verse-text': isTargetedVerse(index),
                'dimmed-verse': !isTargetedVerse(index),
                'verse-context': passageFor(index),
                'verse-context-open': isOpenPassage(index),
                'verse-picked': isPicked(index),
              }"
              :style="passageStyle(index)"
              @click="onVerseClick($event, verse, index)"
            >
              <v-badge
                :content="verse.verseIndex"
                color="count-key-item"
                offset-x="5"
                offset-y="0"
                inline
                role="img"
                aria-live="off"
                :aria-label="t('الآية {n}', { n: verse.verseIndex })"
              ></v-badge>
              <span :id="`v${index + 1}`" class="verse-content">
                <span
                  v-if="inputText"
                  v-html="matcher.mark(verse.verseText)"
                />
                <span v-else>{{ verse.verseText }}</span>
              </span>
              <v-tooltip
                v-if="passageFor(index)"
                activator="parent"
                location="top"
                max-width="360"
                scroll-strategy="close"
                :open-delay="600"
                :open-on-hover="canHover"
                :disabled="isWordMenuOpen || isVerseOpen || isPicking"
                :model-value="openTip === index"
                @update:model-value="setOpenTip(index, $event)"
              >
                <span class="font-weight-bold">{{ passageFor(index).title }}</span>
              </v-tooltip>
            </span>
          </div>
        </div>

        <div v-if="versesBasics.length && shownCount >= blocks.length" class="mt-7 text-center">{{ t('صدق الله العظيم') }}</div>
        <v-progress-linear v-else-if="!dataStore.loadFailed" indeterminate color="primary" :aria-label="t('تنزيل الكتاب..')" />
        <WordSummaryMenu
          v-model="isWordMenuOpen"
          :word="menuWord"
          :target="menuPoint"
        >
          <template #header>
            <v-btn
              size="small"
              variant="text"
              prepend-icon="mdi-text-box-search-outline"
              @click="openVerse"
            >
              {{ t('فتح الآية') }}
            </v-btn>
          </template>
          <template v-if="menuPassage || menuGate" #context>
            <div v-if="menuPassage" class="px-4 pb-2 text-caption text-medium-emphasis">
              {{ t('الآية {n}', { n: versesBasics[target.verseIndex - 1]?.verseIndex }) }} · {{ menuPassage.title }}
            </div>
            <div v-if="menuGate" class="px-4 pb-2"><GateChip :gate="menuGate" /></div>
          </template>
        </WordSummaryMenu>
      </div>
    </div>
    <VerseSelection v-if="isPicking" :range="pickedRange" @close="stopPicking" />
    <SuraThreadBar
      v-if="!isPicking && thread && showContextColors && passages.length"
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
import { matcherOf } from "@/utils/arabicUtils"
import { isControl, restoreScroll, useWindow } from "@/mixins/window"
import { useBackCloses, useReturn } from "@/hooks/useWayBack"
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
import WordSummaryMenu from "@/components/Word/WordSummaryMenu.vue"
import VerseSelection from "@/components/Sura/VerseSelection.vue"
import GateChip from "@/components/Verse/GateChip.vue"
import { gateOfVerse, isInEnding } from "@/utils/gates"
import { suraTitle } from "@/utils/suraUtils"
import { topWindow } from "@/utils/topWindow"
import { highlightWord, wordAtPoint } from "@/utils/wordAtPoint"

const { scrollToActiveItem } = useWindow()
const store = useStore()
const dataStore = useDataStore()
const route = useRoute()

const props = defineProps(["inputText", "versesBasics"])
const emit = defineEmits(["verseSelected"])

// One block for a sura. The whole Quran has one for each, and they arrive a few at
// a time: Safari needs seconds to lay out 6236 verses, and stands still meanwhile.
const blocks = computed(() => {
  const all = []
  props.versesBasics.forEach((verse, index) => {
    if (all.at(-1)?.name !== verse.suraName) all.push({ name: verse.suraName, verses: [] })
    all.at(-1).verses.push({ verse, index })
  })
  return all
})

const VERSES_AT_ONCE = 120
const shownCount = ref(1)
const shownBlocks = computed(() => blocks.value.slice(0, shownCount.value))
let blockTimer = null
const showMore = () => {
  let verses = 0
  while (shownCount.value < blocks.value.length && verses < VERSES_AT_ONCE) {
    verses += blocks.value[shownCount.value].verses.length
    shownCount.value++
  }
  if (shownCount.value < blocks.value.length) blockTimer = setTimeout(showMore, 60)
  if (isHeld && blocks.value.length > 1) nextTick(holdPlace)
}
// In the whole Quran the suras above the chosen verse arrive again when the reader comes
// back to it. Until they scroll themselves, the text is kept at that verse.
let isHeld = true
const letGo = () => (isHeld = false)
const holdPlace = () => {
  const verse = Number(store.getTarget?.verseIndex)
  if (isHeld && verse > 1) document.getElementById(`v${verse}`)?.scrollIntoView({ block: "center" })
}
watch(
  blocks,
  () => {
    clearTimeout(blockTimer)
    isHeld = true
    shownCount.value = 1
    if (blocks.value.length > 1) blockTimer = setTimeout(showMore, 60)
  },
  { immediate: true },
)
onUnmounted(() => clearTimeout(blockTimer))

const matcher = computed(() => matcherOf(props.inputText, props.versesBasics))
const target = computed(() => store.getTarget)
const isTargetedVerse = computed(
  () => (index) => index + 1 === parseInt(target.value.verseIndex),
)

// Contexts (السياقات): the text keeps its original flow; a passage only adds a
// background colour. Content and rules: suraContexts.js and AGENTS.md.
const openTip = ref(null)
// A tap also counts as hovering, and the title would cover the text. On a touch
// screen it stands in the word summary.
const canHover = window.matchMedia("(hover: hover)").matches
// What a block shows. In the whole Quran only the block with the change is drawn
// again: the verses inside cannot remember for themselves in a loop within a loop.
const blockMemo = (block) => {
  const at = parseInt(target.value.verseIndex) - 1
  const isHere = at >= block.verses[0].index && at <= block.verses.at(-1).index
  return [
    block,
    props.inputText,
    isHere ? at : -1,
    passages.value,
    showContextColors.value,
    openTip.value,
    passages.value.length > 0 && (isWordMenuOpen.value || isVerseOpen.value),
    isPicking.value,
    picked.value,
  ]
}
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
// The mouse can rest where the text appears: nobody has pointed at anything yet.
const hasPointed = ref(false)
watch(() => [route.fullPath, props.versesBasics.length], () => (hasPointed.value = false))
const setOpenTip = (index, isOpen) => {
  if (isOpen && !hasPointed.value) return
  if (isOpen) {
    openTip.value = index
    return
  }
  if (openTip.value === index) openTip.value = null
}
const goToVerse = (verse) => {
  const { verseText } = props.versesBasics[verse - 1] || {}
  if (verseText) selectVerse(verseText, verse)
  nextTick(() =>
    document.getElementById(`v${verse}`)?.scrollIntoView({ block: "center", behavior: "smooth" }),
  )
}

// Back from a search or a gate: the text stands where it was, also in a long verse. Not
// when the reader has gone on to another verse meanwhile.
const leftAt = ref(null)
watch(() => Number(target.value.verseNumberToQuran), (number) => (leftAt.value = number), { immediate: true })
useReturn("sura-text", {
  page: "sura",
  scroll: [".sura-text-container"],
  state: { leftAt },
  settle: async ({ leftAt: at }, tops) => {
    // Its suras are still arriving: the text is held at the chosen verse (`holdPlace`).
    if (store.isWholeQuran) return false
    // The address is here before the verse it names: from one sura to another.
    const isThere = () => at === Number(target.value.verseNumberToQuran)
    // After a reload the text itself is still on its way.
    const isWaiting = (tries) => tries < 12 || (!props.versesBasics.length && tries < 200)
    for (let tries = 0; (!isThere() || !props.versesBasics.length) && isWaiting(tries); tries++) await new Promise((resolve) => setTimeout(resolve, 50))
    const isSame = isThere()
    if (isSame) restoreScroll(".sura-text-container", tops[0] || 0, target.value.fileName)
    return isSame
  },
})

const isVerseOpen = computed(() => !!route.query.detail)

// Choosing verses to copy or share: the first tap sets one end, each other tap the other
// end. The same verse again, while it stands alone, lets go of it.
const contexts = ref(null)
const isPicking = ref(false)
const picked = ref(null) // { start, end }, places in the list
const isPicked = (index) =>
  !!picked.value && index >= Math.min(picked.value.start, picked.value.end) && index <= Math.max(picked.value.start, picked.value.end)
const pick = (index) => {
  if (!picked.value) picked.value = { start: index, end: index }
  else if (picked.value.start === picked.value.end && picked.value.start === index) picked.value = null
  else picked.value = { ...picked.value, end: index }
}
const pickedRange = computed(() => {
  if (!picked.value) return null
  const [from, to] = [picked.value.start, picked.value.end].sort((a, b) => a - b).map((index) => Number(props.versesBasics[index]?.verseNumberToQuran))
  return from && to ? { from, to } : null
})
const startPicking = () => {
  isWordMenuOpen.value = false
  openTip.value = null
  picked.value = null
  isPicking.value = true
}
const stopPicking = () => {
  isPicking.value = false
  picked.value = null
}
useBackCloses(() => isPicking.value && !isVerseOpen.value && store.getActiveSuraTab === "suraText", stopPicking)
// Another sura: what was chosen is no longer on screen.
watch(() => props.versesBasics[0]?.verseNumberToQuran, stopPicking)
const isReading = ref(false)
useBackCloses(() => isReading.value && !isVerseOpen.value, () => (isReading.value = false))
useBackCloses(() => isQuranOpen.value, () => (isQuranOpen.value = false))

// Where the reader has scrolled to. Reading does not choose a verse, but "continue
// reading" and the way back from another tab lead there.
const PAUSE = 900
let scrolled = null
let scrollTimer = null
const onScroll = ({ target: container }) => {
  clearTimeout(scrollTimer)
  if (!container.clientHeight || isVerseOpen.value) return
  scrollTimer = setTimeout(() => {
    const { left, width, top } = container.getBoundingClientRect()
    if (!width || route.name !== "sura") return
    scrolled = { top: container.scrollTop, at: leftAt.value }
    // The page went to the chosen verse by itself and left some lines above it: that verse
    // is the place, not the one that happens to stand above.
    const own = container.querySelector(".active-verse-text")?.getBoundingClientRect().top - top
    if (suraNumber.value && own > -20 && own < 150) return store.setLastRead({ sura: suraNumber.value, name: target.value.suraName, verse: Number(target.value.verseIndex) })
    const verse = [40, 80, 120]
      .map((down) => document.elementFromPoint(left + width / 2, top + down)?.closest(".verse-hit"))
      .find(Boolean)
    const number = Number(verse?.querySelector(".verse-content")?.id.slice(1))
    if (number && suraNumber.value) store.setLastRead({ sura: suraNumber.value, name: target.value.suraName, verse: number })
  }, PAUSE)
}
onUnmounted(() => clearTimeout(scrollTimer))
const restorePlace = () => {
  if (!scrolled?.top || scrolled.at !== leftAt.value) return false
  restoreScroll(".sura-text-container", scrolled.top, target.value.fileName)
  return true
}
defineExpose({ startReading: () => (isReading.value = true), startPicking, openContexts: () => contexts.value?.open(), restorePlace })
// Fullscreen gives way to the verse view and comes back after it.
const isReadingShown = computed(() => isReading.value && !isVerseOpen.value)

// Two gestures. One click on a word selects its verse and opens the word summary
// (also right-click, or press and hold). A double click, the verse number, Enter
// or the button in the summary opens the verse view.
const DOUBLE_CLICK = 220
let clickTimer = null
const isWordMenuOpen = ref(false)
const menuWord = ref("")
const menuPoint = ref(undefined)
let pressTimer = null
// When a long press or a right click opened the menu.
let pressedAt = 0
const openWordMenu = (x, y) => {
  if (isPicking.value) return false
  const found = wordAtPoint(x, y)
  if (!found) return false
  const { rect } = found
  const verseNumber = parseInt(found.verse.id.slice(1))
  const verse = props.versesBasics[verseNumber - 1]
  if (verse) selectVerse(verse.verseText, verseNumber)
  // After this event: an open menu treats it as a click outside and closes.
  setTimeout(() => {
    menuWord.value = found.word
    menuPoint.value = { rect, node: found.verse }
    isWordMenuOpen.value = true
    highlightWord(found.range)
  })
  return true
}
watch(isWordMenuOpen, (open) => !open && highlightWord(null))
const menuPassage = computed(() =>
  showContextColors.value
    ? passageByVerse.value.get(parseInt(target.value.verseIndex))
    : null,
)
// The word is one of the two names the verse ends with.
const menuGate = computed(() => {
  // From the list, so that a verse of the whole Quran knows its sura.
  const gate = isWordMenuOpen.value && gateOfVerse(props.versesBasics[target.value.verseIndex - 1])
  return gate && isInEnding(target.value, menuWord.value) ? gate : null
})
const openVerse = () => {
  isWordMenuOpen.value = false
  openTip.value = null
  const verse = props.versesBasics[parseInt(target.value.verseIndex) - 1]
  if (verse) emit("verseSelected", verse)
}
const onVerseClick = (event, verse, index) => {
  // A long press already opened the menu.
  if (Date.now() - pressedAt < 800) return
  clearTimeout(clickTimer)
  if (isPicking.value) return pick(index)
  // The second click of a double click.
  if (event.detail > 1) return
  selectVerse(verse.verseText, index + 1)
  if (event.target.closest(".v-badge")) return openVerse()
  // A little later, so a double click does not flash the summary first.
  const { clientX, clientY } = event
  clickTimer = setTimeout(() => openWordMenu(clientX, clientY), DOUBLE_CLICK)
}
const onDoubleClick = (event) => {
  if (isPicking.value || !event.target.closest(".verse-hit")) return
  clearTimeout(clickTimer)
  window.getSelection()?.removeAllRanges()
  openVerse()
}
const onWordMenu = (event) => {
  // Android sends contextmenu during a long press too: open the menu once.
  if (Date.now() - pressedAt < 800) return event.preventDefault()
  if (!openWordMenu(event.clientX, event.clientY)) return
  pressedAt = Date.now()
  event.preventDefault()
}
// The finger lifting after a long press must not click the verse, which
// would close the menu that just opened.
const onTouchEnd = (event) => {
  cancelLongPress()
  if (Date.now() - pressedAt < 1500 && event.cancelable) event.preventDefault()
}
const onTouchStart = (event) => {
  cancelLongPress()
  const touch = event.touches[0]
  if (!touch || event.touches.length > 1) return
  pressTimer = setTimeout(() => {
    if (Date.now() - pressedAt < 800) return
    if (openWordMenu(touch.clientX, touch.clientY)) {
      pressedAt = Date.now()
      window.getSelection()?.removeAllRanges()
    }
  }, 550)
}
const cancelLongPress = () => {
  clearTimeout(pressTimer)
  pressTimer = null
}

const handleKeyNavigation = (event) => {
  if ([" ", "PageUp", "PageDown", "Home", "End"].includes(event.key)) letGo()
  // Another tab of the sura is on screen, and this one only waits.
  if (store.getActiveSuraTab !== "suraText") return
  // The verse view has its own keys, and typing in a field is not for the text.
  if (isVerseOpen.value || isControl(event.target)) return
  if (event.key === "Escape" && isReading.value && !topWindow()) {
    isReading.value = false
    return
  }
  if (isPicking.value && ["ArrowUp", "ArrowDown"].includes(event.key)) {
    event.preventDefault()
    const last = props.versesBasics.length - 1
    const at = picked.value ? picked.value.end + (event.key === "ArrowUp" ? -1 : 1) : Number(target.value.verseIndex || 1) - 1
    const end = Math.min(last, Math.max(0, at))
    picked.value = { start: picked.value?.start ?? end, end }
    nextTick(() => document.getElementById(`v${end + 1}`)?.scrollIntoView({ block: "nearest" }))
    return
  }
  if (!target.value.verseIndex || isWordMenuOpen.value || isPicking.value) return
  if (!["ArrowUp", "ArrowDown", "Enter"].includes(event.key)) return

  if (event.key === "Enter") {
    openVerse()
    return
  }

  const currentIndex = target.value.verseIndex - 1
  const newIndex =
    event.key === "ArrowUp"
      ? Math.max(0, currentIndex - 1)
      : Math.min(props.versesBasics.length - 1, currentIndex + 1)

  event.preventDefault()
  selectVerse(props.versesBasics[newIndex].verseText, newIndex + 1)
  nextTick(() =>
    document.getElementById(`v${newIndex + 1}`)?.scrollIntoView({ block: "nearest" }),
  )
}

onMounted(async () => {
  scrollToActiveItem(".active-verse-text", ".sura-text-container")
  await nextTick()
  window.addEventListener("keydown", handleKeyNavigation)
})

onUnmounted(() => {
  window.removeEventListener("keydown", handleKeyNavigation)
  clearTimeout(clickTimer)
  highlightWord(null)
})

const selectVerse = (verse, index) => {
  store.setTarget({
    ...store.getTarget,
    verseIndex: index,
    verseText: verse,
    verseNumberToQuran: props.versesBasics[index - 1]?.verseNumberToQuran,
  })
}
</script>

<style lang="scss" scoped>
@import "@/styles/variables.scss";

.sura-text-container {
  outline: none;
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

@media (max-width: 600px), (max-height: 480px) {
  .reading-row {
    display: block;
  }

  /* The context tools share the basmala line. */
  .reading-tools {
    display: contents;
  }

  /* It would cover words here: the title has the button instead. */
  .reading-toggle {
    display: none;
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
  /* Over the app bar, under menus and dialogs (2000 and up). */
  z-index: 1900;
  max-width: none;
  height: 100vh !important;
  height: 100dvh !important;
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

.sura-name {
  padding-block: 28px 8px;
  text-align: center;
  font-weight: 700;
  color: rgb(var(--v-theme-count-key-item));
}

/* No iOS callout on a long press: it opens the word summary instead. */
.verse-container {
  -webkit-touch-callout: none;
}

.verse-content {
  display: inline;
  /* Above the bar of the chosen verses, when the arrow keys lead here. */
  scroll-margin-block: 90px;
}

::highlight(chosen-word) {
  background-color: rgba(128, 128, 128, 0.35);
  text-decoration: underline;
  text-underline-offset: 0.35em;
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

/* Chosen to be copied: over every other colour. */
.verse-hit.verse-picked {
  opacity: 1;
  border-radius: 0;
  background-color: rgba(var(--v-theme-primary), 0.34) !important;
}

.verse-context-open {
  --context-boost: 0.1;
}

.active-verse-text.verse-context {
  --context-boost: 0.22;
}
</style>
