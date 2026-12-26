<template>
  <v-card variant="outlined" class="pill-group verses-tile d-flex flex-column">
    <v-card-title class="d-flex align-center flex-wrap ga-2 text-medium-emphasis text-subtitle-1 text-wrap">
      {{ title || t("آيات {word} ({n})", { word: name || word, n: verseCount }) }}
      <v-spacer />
      <slot name="actions" />
      <AppNumbersToggle />
    </v-card-title>
    <div v-if="attached" class="px-4 pb-2 text-caption text-medium-emphasis">
      {{ t("لم ترد العبارة وحدها، بل متصلة بحرف قبلها أو بعدها.") }}
    </div>
    <div v-if="loose" class="px-4 pb-2 text-caption text-medium-emphasis">
      {{ t("لم نجد العبارة بهذا اللفظ. هذه آيات فيها كلماتها أو أكثرها.") }}
    </div>
    <div v-if="more" class="px-3 pb-2">
      <v-btn size="small" variant="tonal" color="primary" @click="emit('more')">
        {{ t("مع المتصلة بحرف: {n} آية", { n: more }) }}
      </v-btn>
    </div>
    <div
      ref="overflow"
      class="pill-group-overflow flex-grow-1 px-sm-4"
      dir="rtl"
      lang="ar"
      @scroll="onScroll"
    >
      <VFadeTransition group hide-on-leave>
        <VerseCardItem
          v-for="(verse, index) in verses"
          :item="verse"
          :key="`${word}-${verse.originalIndex ?? verse.verseNumberToQuran}`"
          :index="index"
          :textToHighlight="textToHighlight"
          :exact="exact"
          :highlightWords="highlightWords"
          :active="parseInt(targetedVerseIndex) === verse.verseNumberToQuran"
          :class="{
            'active-verse-text':
              parseInt(targetedVerseIndex) === verse.verseNumberToQuran,
          }"
          @click="emit('verseSelected', verse)"
        />
      </VFadeTransition>
      <div class="mt-5 mb-6 text-center">{{ t('صدق الله العظيم') }}</div>
    </div>
  </v-card>
</template>

<script setup>
import AppNumbersToggle from "@/components/App/AppNumbersToggle.vue"
import { t } from "@/i18n"
import VerseCardItem from "@/components/Verse/VerseCardItem.vue"

const props = defineProps({
  word: {
    type: String,
    default: "",
  },
  verses: {
    type: Array,
    default: () => [],
  },
  verseCount: {
    type: Number,
    default: 0,
  },
  // The word as the text writes it.
  name: { type: String, default: "" },
  // In place of "verses of {word}".
  title: { type: String, default: "" },
  // Mark these words instead of the text above.
  highlightWords: { type: Array, default: null },
  // The phrase was found only with letters attached to it.
  attached: { type: Boolean, default: false },
  // Only its words were found, not the phrase.
  loose: { type: Boolean, default: false },
  // How many verses there are with those too, if that is more.
  more: { type: Number, default: 0 },
  textToHighlight: {
    type: String,
    default: "",
  },
  exact: {
    type: Boolean,
    default: false,
  },
  targetedVerseIndex: {
    type: [String, Number],
    default: 0,
  },
  handleInfiniteScroll: {
    type: Function,
    default: () => {},
  },
})

const emit = defineEmits(["verseSelected", "more"])
const overflow = ref(null)
const alignedTo = ref("")
let userScrolled = false
let locking = false
let retries = 0

const onScroll = (event) => {
  if (!locking) userScrolled = true
  props.handleInfiniteScroll(event)
}

const scrollToActive = async () => {
  const key = `${props.word}:${props.targetedVerseIndex}`
  if (alignedTo.value === key || userScrolled) return

  await nextTick()
  const container = overflow.value
  const active = container?.querySelector(".active-verse-text")
  if (!container || !active) {
    if (retries < 5) {
      retries += 1
      requestAnimationFrame(scrollToActive)
    }
    return
  }

  const top =
    active.getBoundingClientRect().top -
    container.getBoundingClientRect().top +
    container.scrollTop
  locking = true
  alignedTo.value = key
  container.scrollTop = Math.max(0, top - 8)
  locking = false
  retries = 0
}

watch(
  () => props.word,
  () => {
    userScrolled = false
    alignedTo.value = ""
    retries = 0
    // Another list begins at its first verse, or at the verse the reader was at.
    if (overflow.value?.scrollTop) {
      locking = true
      overflow.value.scrollTop = 0
      requestAnimationFrame(() => (locking = false))
    }
    scrollToActive()
  },
)
watch(() => props.verses.length, () => {
  if (userScrolled) return
  scrollToActive()
})
onMounted(scrollToActive)

</script>

<style scoped>
.verses-tile {
  min-height: 0;
  overflow: hidden;
}

.verses-tile .pill-group-overflow {
  min-height: 0;
  overflow-y: auto;
}

/* The text is the main thing: larger, with room to breathe. */
.verses-tile :deep(.verse-card-item) {
  max-width: 900px !important;
}
.verses-tile :deep(.verse-card-item-text) {
  font-size: 1.5rem !important;
  line-height: 2.3;
  opacity: 1;
}


</style>
