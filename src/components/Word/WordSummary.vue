<template>
  <div class="word-summary" dir="rtl">
    <header class="d-flex align-center ga-2 px-4 pt-3 pb-2">
      <span class="text-h5 font-weight-bold">{{ word }}</span>
      <v-chip v-if="root" size="small" variant="tonal" color="primary">
        {{ t('الجذر {root}', { root }) }}
      </v-chip>
      <v-spacer />
      <slot name="header" />
    </header>
    <slot name="context" />
    <v-divider />

    <div class="word-body px-4 py-2">
      <section class="aspect">
        <h3 class="aspect-name">
          <v-icon icon="mdi-book-open-page-variant-outline" size="16" />
          {{ t('المعنى') }}
        </h3>
        <p v-if="loadingMeaning && !meaning" class="text-medium-emphasis">
          {{ t('جارٍ البحث في المعاجم…') }}
        </p>
        <template v-else-if="meaning">
          <p>
            <strong>{{ meaning.headword }}:</strong>
            {{ meaning.text }}
          </p>
          <div v-if="meaning.dictionary" class="source">{{ meaning.dictionary }}</div>
        </template>
        <p v-else class="text-medium-emphasis">
          {{ t('لا تعريف موجزًا لهذه الكلمة في المعاجم.') }}
        </p>
      </section>

      <section v-if="letters.length" class="aspect">
        <h3 class="aspect-name">
          <v-icon icon="mdi-abjad-arabic" size="16" />
          {{ root ? t('حروف الجذر') : t('الحروف') }}
        </h3>
        <ul class="letters">
          <li v-for="item in letters" :key="item.letter">
            <span class="letter">{{ item.letter }}</span>
            <span>{{ item.short }}</span>
          </li>
        </ul>
        <div class="source">{{ t('قراءة في معاني الحروف، وليست حكمًا معجميًا.') }}</div>
      </section>

      <section v-if="derivatives.count > 1" class="aspect">
        <h3 class="aspect-name">
          <v-icon icon="mdi-family-tree" size="16" />
          {{ counted(derivatives.count, DERIVATIVE) }} {{ t('من الجذر') }}
        </h3>
        <p>{{ derivatives.top.join("، ") }}…</p>
      </section>

      <section v-if="occurrences.count" class="aspect">
        <h3 class="aspect-name">
          <v-icon icon="mdi-format-list-numbered" size="16" />
          {{ t('في القرآن') }}
        </h3>
        <p>
          {{ isEnglish ? "Appears" : "وردت" }} {{ counted(occurrences.count, TIME) }}
          {{ isEnglish ? "in" : "في" }} {{ counted(occurrences.suras, SURA) }}
        </p>
      </section>
    </div>

    <v-divider />
    <div class="pa-3">
      <v-btn
        ref="moreButton"
        block
        color="primary"
        variant="flat"
        prepend-icon="mdi-magnify"
        @click="emit('more')"
      >
        {{ t('تفاصيل أكثر') }}
      </v-btn>
    </div>
  </div>
</template>

<script setup>
import { isEnglish, t } from "@/i18n"
import { computed, ref, watch } from "vue"
import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { filterWords } from "@/utils/wordFilter"
import { fetchWordData, fetchWordRootDataFromStore } from "@/utils/dictionaryUtils.js"
import { pickMeaning } from "@/utils/shortMeaning"
import { ROOT_MEANINGS } from "@/assets/rootMeanings"
import { lettersOf } from "@/assets/letterMeanings"
import { isSameWord, plainWord } from "@/hooks/useWordSearch"

const props = defineProps({ word: { type: String, required: true } })
const emit = defineEmits(["more"])

const store = useStore()
const dataStore = useDataStore()

// Arabic counted nouns: one, two, 3–10 (plural), 11 and more (singular).
const TIME = ["مرة واحدة", "مرتين", "مرات", "مرة"]
const SURA = ["سورة واحدة", "سورتين", "سور", "سورة"]
const DERIVATIVE = ["مشتق واحد", "مشتقان", "مشتقات", "مشتقًا"]
const ENGLISH = new Map([
  [TIME, ["time", "times"]],
  [SURA, ["sura", "suras"]],
  [DERIVATIVE, ["form", "forms"]],
])
const counted = (n, forms) => {
  if (isEnglish) return `${n} ${ENGLISH.get(forms)[n === 1 ? 0 : 1]}`
  const [one, two, few, many] = forms
  if (n === 1) return one
  if (n === 2) return two
  return `${n} ${n <= 10 ? few : many}`
}

const plain = computed(() => plainWord(props.word))
const root = computed(() => fetchWordRootDataFromStore(plain.value) || "")
const letters = computed(() => lettersOf(root.value || plain.value))

// The same search as the Tarteel page, so the numbers match what it shows.
const results = computed(() => {
  if (!plain.value) return []
  return filterWords(plain.value, dataStore.getOneQuranFile, root.value || undefined)
    .results || []
})
const derivatives = computed(() => {
  const words = results.value.filter((item) => item.group !== "other")
  return {
    count: words.length,
    top: [...words].sort((a, b) => b.count - a.count).slice(0, 4).map((item) => item.word),
  }
})
const occurrences = computed(() => {
  const exact = results.value.filter((item) => isSameWord(item, plain.value))
  return {
    count: exact.reduce((sum, item) => sum + item.count, 0),
    suras: new Set(exact.flatMap((item) => item.suras)).size,
  }
})

const loadingMeaning = ref(false)
// Our own short meaning of the root comes first; the dictionaries fill the rest.
const meaning = computed(() => {
  const own = ROOT_MEANINGS[root.value]
  if (own) {
    return {
      headword: root.value,
      text: own,
      dictionary: t("معنى مختصر، مسودة لم تُراجع"),
    }
  }
  return pickMeaning(store.getWordMeaning(plain.value), props.word, root.value)
})
watch(
  plain,
  async (word) => {
    if (!word || store.getWordMeaning(word)) return
    loadingMeaning.value = true
    try {
      await fetchWordData(word)
    } catch (error) {
      console.error("Could not load the meaning of", word, error)
    } finally {
      if (word === plain.value) loadingMeaning.value = false
    }
  },
  { immediate: true },
)

// The menu calls this once it is shown, so a keyboard reader lands on the
// one action.
const moreButton = ref(null)
defineExpose({
  focus: () => moreButton.value?.$el?.focus({ preventScroll: true }),
})
</script>

<style scoped>
.word-body {
  max-height: min(46vh, 360px);
  overflow-y: auto;
  font-size: 0.9rem;
  line-height: 1.7;
}

.aspect + .aspect {
  margin-top: 10px;
}

.aspect-name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.75rem;
  font-weight: 700;
  color: rgb(var(--v-theme-primary));
}

.letters {
  list-style: none;
  padding: 0;
}

.letters li {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.letter {
  min-width: 1.5em;
  font-size: 1.05rem;
  font-weight: 700;
}

.source {
  font-size: 0.7rem;
  opacity: 0.65;
}
</style>
