<!--
  The third letter put aside: what the two letters say by themselves, and the
  roots that share them, side by side, so the reader can compare.
-->
<template>
  <div class="px-3 pb-2">
    <section class="base pa-2 mb-2">
      <div class="d-flex align-center ga-2">
        <span class="arabic pair">{{ pair[0] }} {{ pair[1] }}</span>
        <span class="text-caption text-medium-emphasis">{{ t("الحرفان وحدهما") }}</span>
      </div>
      <p v-if="base?.summary" class="sense" dir="rtl" lang="ar">{{ base.summary }}</p>
      <p v-else-if="!loading && !failed" class="text-caption text-medium-emphasis mb-0">
        {{ t("لا يشرح ابن فارس هذين الحرفين وحدهما.") }}
      </p>
    </section>
    <!-- Before the comparison, not after it. -->
    <p class="text-caption text-medium-emphasis mb-2">
      {{ t("تشابه في الصوت لا يعني دائمًا تشابهًا في المعنى. انظر واحكم بنفسك.") }}
    </p>
    <div v-if="failed" class="mb-2">
      <p class="text-body-2 mb-1">{{ t("تعذّر الوصول إلى معجم ابن فارس.") }}</p>
      <v-btn size="small" variant="tonal" prepend-icon="mdi-refresh" @click="load">{{ t("أعد المحاولة") }}</v-btn>
    </div>

    <div class="d-flex text-caption text-medium-emphasis">
      {{ t("جذور تشترك في أول حرفين") }}
      <span class="ms-auto pe-7">{{ t("آيات") }}</span>
    </div>
    <v-progress-linear v-if="loading" indeterminate class="my-1" />
    <ul class="family">
      <li v-for="item in family" :key="item.root">
        <button
          type="button"
          class="row d-flex align-center w-100 pt-2"
          :aria-expanded="item.root === chosen"
          @click="chosen = item.root === chosen ? '' : item.root"
        >
          <span class="arabic root" :class="{ 'text-primary': item.root === root }">
            {{ item.root }}
          </span>
          <span class="text-caption text-medium-emphasis ms-auto me-2">{{ item.verses }}</span>
          <v-icon
            size="small"
            :icon="item.root === chosen ? 'mdi-chevron-up' : 'mdi-chevron-down'"
          />
        </button>
        <!-- قطط is the two letters themselves. -->
        <p v-if="base?.summary && item.root[1] === item.root[2]" class="text-caption text-medium-emphasis mb-0">
          {{ t("معناه أعلاه، مع الحرفين وحدهما.") }}
        </p>
        <p v-else-if="senseOf(item.root)" class="sense" dir="rtl" lang="ar">
          {{ senseOf(item.root) }}
        </p>
        <p v-else-if="!loading && !failed" class="text-caption text-medium-emphasis mb-0">
          {{
            entries.get(item.root)?.otherSense
              ? t("عند ابن فارس مدخلٌ بهذه الحروف، لكن لمعنى آخر غير ما في القرآن.")
              : t("لا مدخل لهذا الجذر عند ابن فارس.")
          }}
        </p>

        <div v-if="item.root === chosen" class="more pb-2">
          <div class="text-caption text-medium-emphasis">
            {{ t("الكلمات: {count} · الآيات: {verses}", item) }}
          </div>
          <div class="words" dir="rtl" lang="ar">{{ item.forms.slice(0, 6).join("، ") }}</div>
          <div v-if="lastLetter(item)" class="text-caption" dir="rtl" lang="ar">
            <b>{{ item.third }}</b>: {{ lastLetter(item) }}
            <span class="text-medium-emphasis">({{ t("قراءة أولية") }})</span>
          </div>
          <v-btn
            v-if="item.root !== root"
            size="small"
            variant="tonal"
            color="primary"
            class="mt-1"
            prepend-icon="mdi-magnify"
            @click="tarteelStore.requestSearch(termFor(item.root, item.forms))"
          >
            {{ t("ابحث عن {root}", { root: item.root }) }}
          </v-btn>
        </div>
      </li>
    </ul>

    <p v-if="source" class="text-caption text-medium-emphasis mt-2 mb-0" dir="rtl" lang="ar">{{ source }}.</p>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue"
import { t } from "@/i18n"
import { useTarteelStore } from "@/stores/TarteelStore"
import { fetchIbnFaris } from "@/utils/dictionaryUtils.js"
import { pairOf } from "@/utils/rootFamily"
import { termFor } from "@/hooks/useWordSearch"
import { LETTER_POSITIONS } from "@/assets/letterPositions"

const props = defineProps({
  root: { type: String, required: true },
  family: { type: Array, required: true },
})

const tarteelStore = useTarteelStore()
const pair = computed(() => pairOf(props.root) || "")
const chosen = ref("")
watch(() => props.root, () => (chosen.value = ""))

// The entries of Ibn Faris: the two letters alone, and each root.
const base = ref(null)
const entries = ref(new Map())
const loading = ref(false)
// The dictionary could not be reached: not the same as having no entry.
const failed = ref(false)
const load = async () => {
  const letters = pair.value
  const { family } = props
  if (!letters) return
  loading.value = true
  failed.value = false
  // He explains قطط under قط. Two letters that are also a particle (من) are
  // found by the doubled root only.
  const twoLetters = async () => {
    const doubled = family.find(({ root }) => root[1] === root[2])
    const written = props.root.slice(0, 2)
    const own = doubled && (await fetchIbnFaris(doubled.root))
    return own?.summary ? own : fetchIbnFaris(written)
  }
  const [alone, ...found] = await Promise.all([
    twoLetters(),
    ...family.map(({ root }) => fetchIbnFaris(root)),
  ])
  if (letters !== pair.value || family.length !== props.family.length) return
  base.value = alone
  entries.value = new Map(family.map(({ root }, i) => [root, found[i]]))
  failed.value = [alone, ...found].includes(undefined)
  loading.value = false
}
// The family can grow when the full text arrives.
watch([pair, () => props.family.length], load, { immediate: true })

// His own opening, word for word: the first sentence, or two when it only says
// "النون والباء كلمتان." A dot inside {…} does not end a sentence.
const SHORT = 45
const sentences = (text) => text.match(/(?:\{[^}]*\}|\[[^\]]*\]|[^.])+\./g) || [text]
const opening = ({ summary }) => {
  // Where the sense of this root stands further down in the entry, the summary leads there.
  const [start, later] = summary.split(" … ")
  if (later) return `${sentences(start)[0]} … ${sentences(later)[0]}`
  const [first, second = ""] = sentences(summary)
  return first.length < SHORT ? first + second : first
}
const senseOf = (root) => {
  const entry = entries.value.get(root)
  if (!entry?.summary) return ""
  return root === chosen.value ? entry.summary : opening(entry)
}
const source = computed(() => {
  const entry = [base.value, ...entries.value.values()].find((item) => item?.title)
  return entry ? `${entry.title}، ${entry.author}` : ""
})

const lastLetter = ({ third }) => LETTER_POSITIONS[third.replace(/[أإآؤئ]/, "ء")]?.[2]
</script>

<style scoped>
.arabic {
  direction: rtl;
  unicode-bidi: isolate;
}
.pair {
  font-size: 1.25rem;
  font-weight: 700;
  white-space: nowrap;
}
.base {
  border-radius: 6px;
  background: rgba(var(--v-theme-primary), 0.08);
}
.family {
  padding: 0;
  list-style: none;
}
.family li {
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.1);
}
.row:hover,
.row:focus-visible {
  background: rgb(var(--v-theme-active-row));
}
.root {
  font-size: 1.05rem;
  font-weight: 700;
}
.sense {
  margin: 0 0 6px;
  font-size: 0.85rem;
  line-height: 1.7;
}
.words {
  font-size: 1rem;
  line-height: 1.9;
}
</style>
