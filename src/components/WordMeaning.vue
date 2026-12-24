<template>
  <div v-if="showHeader && isWordMeaningOpen && phraseWords.length" class="d-flex align-center px-3 pt-3">
    <span class="text-subtitle-2 text-grey-darken-1">
      {{ displayedRoot || activeWord }}
    </span>
    <v-btn
      v-if="phraseWords.length > 1"
      size="x-small"
      variant="tonal"
      class="ms-auto"
      @click="nextWord"
    >
      {{ t('التالي') }}
    </v-btn>
  </div>
  <v-progress-linear v-if="loading" indeterminate color="primary" :aria-label="t('جارٍ البحث في المعاجم…')" />
  <p v-else-if="note" class="pa-3 mb-0 text-body-2 text-medium-emphasis" :dir="isEnglish ? 'ltr' : 'rtl'">{{ note }}</p>
  <v-slide-y-transition mode="out-in">
    <v-list
      v-if="isWordMeaningOpen && !loading && !note"
      :key="results[0]?.meaning[0]?.word"
      dir="rtl"
      lang="ar"
      border
      rounded
      :class="isWordMeaningOpen ? 'tarteel-meaning-overflow' : 'fixed-height'"
    >
      <v-list-item
        v-for="(item, index) in results[0]?.meaning"
        :key="index"
        :link="false"
        :ripple="false"
        class="py-4"
      >
        <div class="text-h5 mb-2">
          {{ item.word }}
        </div>
        <div class="meaning-body">{{ item.meaning }}</div>
        <div class="text-caption text-medium-emphasis mt-3">
          {{ item.dictionary }}
        </div>

        <v-divider v-if="index < results[0]?.meaning.length - 1" class="mt-4" />
      </v-list-item>
    </v-list>
  </v-slide-y-transition>
  <!-- </div> -->
</template>

<script setup>
import { isEnglish, t } from "@/i18n"
import { ref, onMounted, computed, watch } from "vue"
import { useStore } from "@/stores/appStore"
import { fetchWordData, fetchWordRoot } from "@/utils/dictionaryUtils.js"
import { kindOf } from "@/utils/roots"

const store = useStore()

const emit = defineEmits(["update:isWordMeaningOpen", "header"])
const props = defineProps({
  word: {
    type: String,
    required: true,
  },
  root: { type: String, default: "" },
  variant: {
    type: String,
    default: "plain",
  },
  isWordMeaningOpen: {
    type: Boolean,
    default: false,
  },
  showHeader: {
    type: Boolean,
    default: true,
  },
})

const loading = ref(true)
const wordIndex = ref(0)
const displayedRoot = ref("")

const phraseWords = computed(() =>
  (props.word || "").trim().split(/\s+/).filter(Boolean),
)
const activeWord = computed(
  () => phraseWords.value[wordIndex.value] || phraseWords.value[0] || "",
)

const results = computed(() => {
  if (!loading.value) {
    const meaning = store.getWordMeaning(activeWord.value)
    return meaning ? [{ meaning }] : [{ meaning: [] }]
  }
  return [{ meaning: [] }]
})

// A name or a particle has no root. Asked for one, the dictionaries answer with a
// neighbour: وَلْهَى for الله.
const KINDS = {
  name: t("اسم علم: لا نعرض له مداخل من المعاجم."),
  particle: t("معناها من موقعها في الجملة."),
  letters: t("حروف مقطّعة، لا مدخل لها في المعاجم."),
}
const failed = ref(false)
const kind = computed(() => kindOf(displayedRoot.value))
const note = computed(() => {
  if (loading.value || !activeWord.value) return ""
  if (kind.value) return KINDS[kind.value]
  if (failed.value) return t("تعذّر الوصول إلى المعاجم. حاول لاحقًا.")
  return results.value[0].meaning.length ? "" : t("لا مدخل لهذه الكلمة في المعاجم.")
})

const fetchMeanings = async () => {
  const word = activeWord.value
  if (!word) return
  failed.value = false
  loading.value = true
  try {
    // The search knows the root of a typed word better: بقر for البقرة.
    const known = phraseWords.value.length === 1 ? props.root : ""
    displayedRoot.value = known || (await fetchWordRoot(word)) || ""
    if (!kind.value) await fetchWordData(word, displayedRoot.value || null)
  } catch (error) {
    failed.value = word === activeWord.value
    console.error("Could not load the meaning of", word, error)
  } finally {
    // An answer for an earlier word must not end the wait for this one.
    if (word === activeWord.value) loading.value = false
  }
}

const hasNext = computed(() => phraseWords.value.length > 1)

const nextWord = () => {
  if (!hasNext.value) return
  wordIndex.value = (wordIndex.value + 1) % phraseWords.value.length
}

defineExpose({ nextWord })

watch(
  [displayedRoot, activeWord, hasNext],
  () => {
    emit("header", {
      label: displayedRoot.value || activeWord.value,
      hasNext: hasNext.value,
    })
  },
  { immediate: true },
)

onMounted(() => {
  if (!props.word) {
    return
  }
  fetchMeanings()
})

watch(
  () => [props.word, props.root],
  async ([newWord]) => {
    wordIndex.value = 0
    if (newWord) await fetchMeanings()
  },
)
watch(activeWord, async (word) => {
  if (word) await fetchMeanings()
})
</script>

<style scoped>
.text-truncate {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.meaning-body {
  line-height: 1.9;
  white-space: pre-line;
}
</style>
