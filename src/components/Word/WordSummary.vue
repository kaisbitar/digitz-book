<template>
  <div class="word-summary">
    <header class="d-flex align-center ga-2 px-4 pt-3 pb-2">
      <span class="text-h5 font-weight-bold" lang="ar">{{ fullWord(word) }}</span>
      <v-chip v-if="root" size="small" variant="tonal" color="primary">
        {{ kind ? KINDS[kind] : t('الجذر {root}', { root }) }}
      </v-chip>
      <v-spacer />
      <slot name="header" />
      <v-btn ref="closeButton" icon="mdi-close" size="small" variant="text" :aria-label="t('إغلاق')" @click="emit('close')" />
    </header>
    <slot name="context" />
    <v-divider />

    <div class="word-body px-4 py-2">
      <section v-if="note" class="aspect">
        <h3 class="aspect-name">
          <v-icon icon="mdi-note-text-outline" size="16" />
          {{ t('ملاحظتي') }}
        </h3>
        <p class="note">{{ note.note }}</p>
      </section>
      <section class="aspect">
        <h3 class="aspect-name">
          <v-icon icon="mdi-book-open-page-variant-outline" size="16" />
          {{ t('المعنى') }}
        </h3>
        <template v-if="ibnFaris?.summary">
          <p dir="rtl" lang="ar">{{ ibnFaris.summary }}</p>
          <div class="source" dir="rtl" lang="ar">{{ ibnFaris.title }}، {{ ibnFaris.author }}</div>
        </template>
        <p v-if="meaning" dir="rtl" lang="ar" :class="{ 'mt-2': ibnFaris?.summary }">
          <strong>{{ meaning.headword }}:</strong>
          {{ meaning.text }}
          <span v-if="meaning.dictionary" class="source">({{ meaning.dictionary }})</span>
        </p>
        <p v-else-if="hasNoEntry" class="text-medium-emphasis">
          {{ kind === 'letters' ? t('حروف مقطّعة، لا مدخل لها في المعاجم.') : t('معناها من موقعها في الجملة.') }}
        </p>
        <p v-else-if="loadingMeaning" class="text-medium-emphasis">
          {{ t('جارٍ البحث في المعاجم…') }}
        </p>
        <p v-else-if="!ibnFaris?.summary" class="text-medium-emphasis">
          {{ t('لا تعريف موجزًا لهذه الكلمة في المعاجم.') }}
        </p>
      </section>

      <section v-if="numbers.length" class="aspect">
        <h3 class="aspect-name">
          <v-icon icon="mdi-chart-bar" size="16" />
          {{ t('في القرآن') }}
        </h3>
        <dl class="numbers">
          <div v-for="item in shownNumbers" :key="item.label">
            <dt>{{ item.label }}</dt>
            <dd>{{ item.value }}</dd>
          </div>
        </dl>
      </section>

      <section v-if="lines.length > 1" class="aspect">
        <h3 class="aspect-name">
          <v-icon icon="mdi-family-tree" size="16" />
          {{ kind ? t('صور الكلمة ({n})', { n: lines.length }) : `${counted(lines.length, 'form')} ${t('من الجذر')}` }}
        </h3>
        <p dir="rtl" lang="ar">
          <span v-for="item in lines.slice(0, 6)" :key="item.name" class="form">
            {{ item.name }} <span class="source">{{ item.count }}</span>
          </span>
          <template v-if="lines.length > 6">…</template>
        </p>
      </section>

      <details v-if="letters.length" class="aspect" @toggle="$event.target.open && $event.target.scrollIntoView({ block: 'start', behavior: 'smooth' })">
        <summary class="aspect-name">
          <v-icon icon="mdi-abjad-arabic" size="16" />
          {{ root && !kind ? t('حروف الجذر حسب موقعها') : t('حروف الكلمة حسب موقعها') }}
        </summary>
        <ol class="letters" dir="rtl" lang="ar">
          <li v-for="item in letters" :key="item.from">
            <span class="letter">{{ item.letter }}</span>
            <span>
              {{ item.text }}<template v-if="item.to > item.from">، وتكراره يؤكّد المعنى</template>.
              <span class="source">{{ item.name }}: {{ item.short }}</span>
            </span>
          </li>
        </ol>
        <div class="source">{{ t('قراءة في معاني الحروف، وليست حكمًا معجميًا.') }}</div>
      </details>
    </div>

    <v-divider />
    <div class="pa-3">
      <v-btn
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
import { t } from "@/i18n"
import { computed, ref, watch } from "vue"
import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { filterWords } from "@/utils/wordFilter"
import { fetchIbnFaris, fetchWordData } from "@/utils/dictionaryUtils.js"
import { kindOf, rootOf } from "@/utils/roots"
import { pickMeaning } from "@/utils/shortMeaning"
import { useNotesStore } from "@/stores/notesStore"
import { counted } from "@/utils/counted"
import { isSameWord } from "@/utils/sameWord"
import { formGroups } from "@/utils/formGroups"
import { fullWord, writtenForm } from "@/utils/writtenForm"
import { shownText } from "@/utils/verseText"
import { ROOT_MEANINGS } from "@/assets/rootMeanings"
import { lettersByPlace } from "@/assets/letterMeanings"
import { calculateValue } from "@/mixins/counting"
import { plainWord } from "@/hooks/useWordSearch"

const props = defineProps({ word: { type: String, required: true } })
const emit = defineEmits(["more", "close"])

const store = useStore()
const dataStore = useDataStore()

// What is not a root says so: مِن has none.
const KINDS = {
  particle: t("أداة أو ضمير"),
  name: t("اسم علم"),
  letters: t("حروف مقطّعة"),
}

const plain = computed(() => plainWord(props.word))
// What the reader wrote on this word, in this spelling or the one of today.
const notes = useNotesStore()
const note = computed(
  () => notes.getNoteByWord(plain.value) || notes.mine.find(({ word }) => isSameWord(word, plain.value) || isSameWord(word, fullWord(props.word))),
)
// By its vowels: قُلْ is قول, قَلَّ is قلل.
const root = computed(() => rootOf(props.word) || "")
const kind = computed(() => kindOf(root.value))
const letters = computed(() => lettersByPlace((!kind.value && root.value) || plain.value))
// Two words of one spelling keep their meanings apart.
const meaningKey = computed(() => (root.value === (rootOf(plain.value) || "") ? plain.value : props.word))

// The same search as the Tarteel page, so the numbers match what it shows.
const results = computed(() => {
  if (!plain.value) return []
  return filterWords(plain.value, dataStore.getOneQuranFile, root.value || undefined)
    .results || []
})
// Every form of the root, the most frequent first.
const forms = computed(() =>
  results.value
    .filter((item) => item.group !== "other")
    .sort((a, b) => b.count - a.count),
)
// ورحمة and برحمة stand in one line with رحمة, as in the list of the results.
const lines = computed(() =>
  formGroups(forms.value, (!kind.value && root.value) || "")
    .map(({ key, items }) => ({
      name: writtenForm(items.find(({ word }) => word === key)),
      count: items.reduce((sum, item) => sum + item.count, 0),
    }))
    .sort((a, b) => b.count - a.count),
)
// This very word: the same letters and the same vowels. مِن is not مَن, عِلْم is not عَٰلِم. The
// vowel at the end follows the grammar, and a doubled first letter the word before it.
const shape = (word) =>
  word
    .replace(/^(.[\u064B-\u0650\u0652]*)\u0651/, "$1")
    .replace(/[\u064B-\u0652]+$/, (marks) => (marks.includes("\u0651") ? "\u0651" : ""))
const own = computed(() => {
  const wanted = shape(props.word)
  const verses = []
  let count = 0
  for (const verse of dataStore.getOneQuranFile) {
    // The word may come from either text: both have the same words in the same places.
    const full = shownText(verse).trim().split(/\s+/)
    const times = verse.verseText.split(" ").filter((other, at) => shape(other) === wanted || (full[at] && shape(full[at]) === wanted)).length
    if (!times) continue
    count += times
    verses.push(verse)
  }
  return { count, verses, suras: [...new Set(verses.map(({ fileName }) => fileName))] }
})
const total = (items) => items.reduce((sum, item) => sum + item.count, 0)
const timesInSuras = (items) => {
  const suras = new Set(items.flatMap((item) => item.suras)).size
  return `${counted(total(items), 'time')} ${t("في")} ${counted(suras, 'sura')}`
}
const placeOf = ({ fileName, verseIndex }) =>
  `${fileName.replace(/[0-9]/g, "")} ${verseIndex}`

const numbers = computed(() => {
  if (!own.value.count) return []
  const isAlone = total(forms.value) <= own.value.count
  // That a word stands only once is worth a line of its own, and only one.
  if (own.value.count === 1 && isAlone) {
    return [{ label: t("في القرآن كله"), value: `${t("مرة واحدة")}: ${placeOf(own.value.verses[0])}` }]
  }
  const rows = [{ label: t("هذه الكلمة"), value: timesInSuras([own.value]) }]
  // One verse can hold several forms: count it once.
  const verses = new Map(
    forms.value.flatMap((item) => item.verses).map((verse) => [verse.verseNumberToQuran, verse]),
  )
  if (root.value) {
    const share = (verses.size / dataStore.getOneQuranFile.length) * 100
    rows.push(
      ...(isAlone ? [] : [{ label: kind.value ? t("بكل صورها") : t("الجذر كله"), value: timesInSuras(forms.value) }]),
      {
        isExtra: true,
        label: kind.value ? t("آياتها") : t("آيات الجذر"),
        value: `${verses.size} (${share < 1 ? Math.max(share, 0.1).toFixed(1) : Math.round(share)}%)`,
      },
    )
  }
  const perSura = new Map()
  for (const { fileName } of verses.values()) {
    perSura.set(fileName, (perSura.get(fileName) || 0) + 1)
  }
  const [topSura, topCount] = [...perSura].sort((a, b) => b[1] - a[1])[0]
  if (topCount > 1) {
    rows.push({
      isExtra: true,
      label: t("أكثر سورة"),
      value: `${topSura.replace(/[0-9]/g, "")} (${counted(topCount, 'verse')})`,
    })
  }
  // Of a root the first place of the root; of a name or a particle that of this word.
  const first = root.value && !kind.value ? verses.get(Math.min(...verses.keys())) : own.value.verses[0]
  rows.push(
    { label: root.value && !kind.value ? t("أول موضع للجذر") : t("أول موضع"), value: placeOf(first) },
    { isExtra: true, label: t("قيمة الكلمة"), value: calculateValue(plain.value) },
  )
  if (root.value && !kind.value) rows.push({ isExtra: true, label: t("قيمة الجذر"), value: calculateValue(root.value) })
  return rows
})

// How often and where first; shares and values come with the numbers.
const shownNumbers = computed(() =>
  store.getShowNumbers ? numbers.value : numbers.value.filter((item) => !item.isExtra),
)

// Ibn Faris explains the root, in his own words. A short line on the word itself
// comes from the other dictionaries, which take longer to answer.
const ibnFaris = ref(null)
watch(
  root,
  async (value) => {
    ibnFaris.value = null
    const entry = await fetchIbnFaris(value)
    if (value === root.value) ibnFaris.value = entry
  },
  { immediate: true },
)

// The dictionaries are asked by root. A particle has none, and would get the
// meaning of a neighbour: مَنَّ, "he did a favour", for مَن, "who".
const hasNoEntry = computed(() => kind.value === "particle" || kind.value === "letters")
const loadingMeaning = ref(false)
const meaning = computed(() => {
  if (hasNoEntry.value) return null
  // Our own short draft is only for the roots he does not have.
  const own = !ibnFaris.value?.summary && ROOT_MEANINGS[root.value]
  if (own) {
    return {
      headword: root.value,
      text: own,
      dictionary: t("معنى مختصر، مسودة لم تُراجع"),
    }
  }
  return pickMeaning(store.getWordMeaning(meaningKey.value), props.word, root.value)
})
watch(
  meaningKey,
  async (key) => {
    if (!key || hasNoEntry.value) return
    loadingMeaning.value = true
    await fetchWordData(plain.value, root.value, key)
    if (key === meaningKey.value) loadingMeaning.value = false
  },
  { immediate: true },
)

// The menu calls this once it is shown: the keyboard starts at the top of the card.
const closeButton = ref(null)
defineExpose({
  focus: () => closeButton.value?.$el?.focus({ preventScroll: true }),
})
</script>

<style scoped>
.word-body {
  max-height: var(--word-room, min(46dvh, 440px));
  overflow-y: auto;
  font-size: 0.9rem;
  line-height: 1.7;
}

.note {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  overflow: hidden;
  unicode-bidi: plaintext;
  white-space: pre-wrap;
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

summary.aspect-name::-webkit-details-marker {
  display: none;
}
summary.aspect-name {
  padding-block: 4px;
  cursor: pointer;
}
summary.aspect-name::after {
  content: "\25BE";
}
details[open] > summary.aspect-name::after {
  content: "\25B4";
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

.numbers {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 6px 14px;
}

.numbers dt {
  font-size: 0.7rem;
  opacity: 0.65;
}

.numbers dd {
  margin: 0;
  font-weight: 700;
}

.form {
  display: inline-block;
  margin-inline-end: 12px;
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
