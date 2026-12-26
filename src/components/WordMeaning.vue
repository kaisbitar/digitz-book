<!-- What the dictionaries say about a word. Ibn Faris first, from our own server; the
     others are read from another website and come a little later. -->
<template>
  <div>
    <PhraseWords v-if="!isPartOfPhrase" v-model="at" :words="phraseWords" />
    <v-progress-linear v-if="loading" indeterminate color="primary" :aria-label="t('جارٍ البحث في المعاجم…')" />
    <p v-if="note" class="pa-3 mb-0 text-body-2 text-medium-emphasis" :dir="isEnglish ? 'ltr' : 'rtl'">{{ note }}</p>
    <!-- One click to each book. -->
    <div v-if="books.length > 1" class="d-flex flex-wrap ga-1 px-3 pt-2" dir="rtl" lang="ar">
      <v-btn v-for="book in books" :key="book.name" size="x-small" variant="text" class="px-1" @click="goTo(book.at)">
        {{ book.name }}
      </v-btn>
    </div>
    <ol v-if="entries.length" ref="list" class="entries" dir="rtl" lang="ar">
      <li v-for="(item, index) in entries" :key="index" class="pa-3">
        <div class="d-flex align-baseline flex-wrap ga-2">
          <h3 class="text-h6">{{ item.word }}</h3>
          <span class="text-caption text-medium-emphasis">{{ item.dictionary }}</span>
        </div>
        <div class="meaning-body">{{ isLong(item) && !opened.has(index) ? opening(item.meaning) : item.meaning }}</div>
        <!-- The book as we have it has gaps; its text is quoted as it is. -->
        <div v-if="/\.{6,}/.test(item.meaning)" class="text-caption text-medium-emphasis">
          {{ t("النقاط موضع نقصٍ في هذه النسخة من الكتاب.") }}
        </div>
        <v-btn v-if="isLong(item)" size="small" variant="text" class="px-1" :aria-expanded="opened.has(index)" @click="toggle(index)">
          {{ opened.has(index) ? t("أقل") : t("بقية المدخل") }}
        </v-btn>
      </li>
    </ol>
    <p v-if="missingBooks" class="px-3 text-caption text-medium-emphasis">{{ missingBooks }}</p>
    <v-btn v-if="failed || missingBooks" size="small" variant="tonal" class="mx-3 mb-3" prepend-icon="mdi-refresh" @click="fetchMeanings">
      {{ t("أعد المحاولة") }}
    </v-btn>
  </div>
</template>

<script setup>
import { computed, ref, watch, onUnmounted } from "vue"
import { isEnglish, t } from "@/i18n"
import { useStore } from "@/stores/appStore"
import { fetchWordData } from "@/utils/dictionaryUtils.js"
import { kindOf, rootOf } from "@/utils/roots"
import PhraseWords from "@/components/Tarteel/PhraseWords.vue"

const store = useStore()

const props = defineProps({
  // A word, or a phrase whose words can be chosen.
  word: { type: String, required: true },
  // The search knows the root of a typed word better: بقر for البقرة.
  root: { type: String, default: "" },
  // Another part of the page lets the reader choose the word.
  isPartOfPhrase: { type: Boolean, default: false },
  // Still being typed: the dictionaries are asked for the whole word only.
  isTyping: { type: Boolean, default: false },
})

const phraseWords = computed(() => (props.word || "").trim().split(/\s+/).filter(Boolean))
// A phrase opens at its first word that has a root: not at يا.
const firstWithRoot = () => {
  const found = phraseWords.value.findIndex((word) => rootOf(word) && !kindOf(rootOf(word)))
  return Math.max(0, found)
}
const at = ref(firstWithRoot())
const activeWord = computed(() => phraseWords.value[at.value] || phraseWords.value[0] || "")
const activeRoot = computed(() => (phraseWords.value.length === 1 && props.root) || rootOf(activeWord.value) || "")
const key = computed(() => `${activeWord.value} ${activeRoot.value}`)

// A name or a particle has no root. Asked for one, the dictionaries answer with a
// neighbour: وَلْهَى for الله.
const KINDS = {
  name: t("اسم علم: لا نعرض له مداخل من المعاجم."),
  particle: t("معناها من موقعها في الجملة."),
  letters: t("حروف مقطّعة، لا مدخل لها في المعاجم."),
}
// Written together with what they call, so the list of roots has them only there.
const CALLS = ["يا", "ويا", "أيا", "ها"]
const kind = computed(() => (CALLS.includes(activeWord.value) ? "particle" : kindOf(activeRoot.value)))

const loading = ref(false)
const answer = ref({})
const failed = computed(() => !!answer.value.ibnFarisFailed && !!answer.value.othersFailed)
const missingBooks = computed(() => {
  if (failed.value) return ""
  if (answer.value.ibnFarisFailed) return t("تعذّر الوصول إلى معجم ابن فارس.")
  return answer.value.othersFailed ? t("المعاجم الأخرى لا تجيب الآن.") : ""
})
const entries = computed(() => (kind.value ? [] : store.getWordMeaning(key.value) || []))
const note = computed(() => {
  if (!activeWord.value) return ""
  if (kind.value) return KINDS[kind.value]
  if (failed.value) return t("تعذّر الوصول إلى المعاجم. حاول لاحقًا.")
  if (loading.value) return ""
  if (answer.value.otherSense) return t("عند ابن فارس مدخلٌ بهذه الحروف، لكن لمعنى آخر غير ما في القرآن.")
  // Of books that did not answer nothing can be said.
  return entries.value.length || missingBooks.value ? "" : t("لا مدخل لهذه الكلمة في المعاجم.")
})

// While a word is being typed only a rest asks the dictionaries: not for every half word.
const REST = 800
let rest = null
const fetchMeanings = () => {
  clearTimeout(rest)
  opened.value = new Set()
  answer.value = {}
  loading.value = !!activeWord.value && !kind.value
  if (!loading.value) return
  if (props.isTyping) rest = setTimeout(ask, REST)
  else ask()
}
onUnmounted(() => clearTimeout(rest))
const ask = async () => {
  const asked = key.value
  const found = await fetchWordData(activeWord.value, activeRoot.value || null, asked)
  // An answer for an earlier word says nothing about this one.
  if (asked !== key.value) return
  answer.value = found
  loading.value = false
}

watch(
  () => props.word,
  () => (at.value = firstWithRoot()),
)

// Long entries open with their first sentences: the core sense stands there.
const LONG = 700
const SHOWN = 420
const opened = ref(new Set())
const isLong = ({ meaning }) => meaning.length > LONG
const opening = (text) => {
  const end = text.slice(SHOWN).search(/[.؛\n]/)
  return `${text.slice(0, SHOWN + (end >= 0 && end < 160 ? end + 1 : 0)).trimEnd()} …`
}
const toggle = (index) => {
  const next = new Set(opened.value)
  if (!next.delete(index)) next.add(index)
  opened.value = next
}

const list = ref(null)
const books = computed(() => {
  const found = new Map()
  entries.value.forEach(({ dictionary }, index) => {
    const name = dictionary.split("،")[0].replace(/["\]]+$/, "").trim()
    if (name && !found.has(name)) found.set(name, index)
  })
  return [...found].map(([name, index]) => ({ name, at: index }))
})
const goTo = (index) => list.value?.children[index]?.scrollIntoView({ block: "start", behavior: "smooth" })

watch([key, () => props.isTyping], fetchMeanings, { immediate: true })
</script>

<style scoped>
.entries {
  padding: 0;
  list-style: none;
}
.entries > li + li {
  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.1);
}
.meaning-body {
  line-height: 1.9;
  white-space: pre-line;
}
</style>
