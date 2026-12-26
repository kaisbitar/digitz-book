<template>
  <v-card
    hover
    class="px-4 pt-4 pb-4 mt-2 mb-2 mx-auto verse-card-item"
    max-width="720"
    @click="handleClick"
    variant="outlined"
  >
    <div class="d-flex mb-2">
      <v-card-subtitle class="">
        <v-badge :content="index + 1" inline class="me-2" />
        <bdi>{{ suraNumber }} {{ suraName }}</bdi> - {{ t('آية') }} {{ item.verseIndex }}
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
  index: Number,
  active: Boolean,
})
const emit = defineEmits(["verseClicked"])

const showTashkeel = ref(true)
const displayText = computed(() => {
  if (showTashkeel.value) return props.item.verseText
  return props.item.verseText.replace(/[\u064B-\u0652\u0670]/g, "")
})

// Each word stays as it is; the marked ones get a background around them.
const forms = computed(() => new Set(props.highlightWords || []))
const markedText = computed(() => {
  if (!props.highlightWords) return highlight(displayText.value, props.textToHighlight, props.exact)
  return displayText.value
    .split(" ")
    .map((word) =>
      forms.value.has(word) || forms.value.has(word.replace(/[\u064B-\u0652\u0670]/g, ""))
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
<style scoped></style>
