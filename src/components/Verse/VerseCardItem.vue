<template>
  <v-card
    hover
    class="px-4 pt-4 pb-4 mt-2 mb-2 mx-auto verse-card-item"
    max-width="720"
    @click="handleClick"
    variant="outlined"
  >
    <div class="d-flex mb-2">
      <v-card-subtitle>
        <!-- The way to the verse for the keyboard; the click goes on to the card. -->
        <button type="button" class="place">
          <v-badge :content="index + 1" inline color="count-key-item" class="me-2" role="img" aria-live="off" :aria-label="String(index + 1)" />
          <bdi>{{ suraNumber }} {{ suraName }}</bdi> - {{ t('آية') }} {{ item.verseIndex }}
        </button>
      </v-card-subtitle>
      <v-btn
        :disabled="!canShare"
        @click.stop.prevent="copyVerseText"
        size="small"
        class="ms-auto"
        variant="text"
        :color="isCopied ? 'success' : undefined"
        :aria-label="t('انسخ الآية')"
      >
        <v-icon size="small">
          {{ isCopied ? "mdi-check" : "mdi-content-copy" }}</v-icon
        >
        {{ isCopied ? t('تم النسخ') : "" }}
      </v-btn>
      <!-- <v-btn
        @click.stop.prevent="toggleTashkeel"
        size="small"
        class="mr-2"
        :color="showTashkeel ? undefined : 'primary'"
        >وو
      </v-btn> -->
    </div>
    <v-card-text
      class="verse-card-item-text pa-1"
      dir="rtl"
      lang="ar"
      v-html="markedText"
    />

    <div v-if="store.getShowNumbers" class="d-flex flex-row-reverse flex-wrap" dir="rtl" :style="{ maxWidth: '1091px' }">
      <AppMetaData :metaData="countData" class="d-flex" />
      <AppMetaData :metaData="indexData" class="d-flex mr-3" />
    </div>
  </v-card>
</template>

<script setup>
import { useVerseShare } from "@/hooks/useVerseShare"
import { useStore } from "@/stores/appStore"
import { t } from "@/i18n"
import { useInputFiltering } from "@/mixins/inputFiltering"
import { useCounting } from "@/mixins/counting"

const store = useStore()
const { highlight } = useInputFiltering()
const { calculateValue, countVerseLetters } = useCounting()

const props = defineProps({
  item: Object,
  textToHighlight: String,
  exact: {
    type: Boolean,
    default: false,
  },
  highlightWords: { type: Array, default: null },
  // Or: whoever shows the card marks the text.
  mark: { type: Function, default: undefined },
  index: Number,
  active: Boolean,
})
const emit = defineEmits(["verseClicked"])

const showTashkeel = ref(true)
const displayText = computed(() => {
  if (showTashkeel.value) return props.item.verseText
  return props.item.verseText.replace(/[\u064B-\u0652\u0670]/g, "")
})

// Each word stays as it is; the marked ones get a background around them. `not` are
// words with the same letters that are another word: مَنَّ beside مِن.
const forms = computed(() => new Set(props.highlightWords || []))
const others = computed(() => new Set(props.highlightWords?.not || []))
const isMarked = (word) =>
  forms.value.has(word) || (forms.value.has(word.replace(/[\u064B-\u0652\u0670]/g, "")) && !others.value.has(word))
const markedText = computed(() => {
  if (props.mark) return props.mark(displayText.value)
  if (!props.highlightWords) return highlight(displayText.value, props.textToHighlight, props.exact)
  return displayText.value
    .split(" ")
    .map((word) =>
      isMarked(word)
        ? `<span class="highlight-match">${word}</span>`
        : word,
    )
    .join(" ")
})

const toggleTashkeel = () => {
  showTashkeel.value = !showTashkeel.value
}

const suraNumber = computed(() => {
  const numberPart = props.item.fileName
    .replace(/[ء-٩]/g, "")
    .replace(/\s/g, "")
  return parseInt(numberPart, 10).toString()
})

const suraName = computed(() => props.item.fileName.replace(/[0-9]/g, ""))

const handleClick = () => {
  emit("verseClicked")
}

const { isCopied, canShare, copyVerse } = useVerseShare()
const copyVerseText = () => copyVerse(props.item)

const indexData = computed(() => ({
  كلمة: {
    value: props.item.verseText.split(" ").length,
    color: "word-count",
  },
}))

const countData = computed(() => ({
  حرف: {
    value: countVerseLetters(props.item.verseText),
    color: "letter-count",
  },
  مصحف: {
    value: parseInt(props.item.verseNumberToQuran),
    color: "verse-number-to-quran",
  },
  مرقوم: {
    value: calculateValue(props.item.verseText),
    color: "word-count",
  },
}))
</script>
<style scoped>
.place {
  font: inherit;
  color: inherit;
}
</style>
