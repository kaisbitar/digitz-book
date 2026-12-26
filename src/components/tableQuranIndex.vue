<!-- The list of suras. Narrow: number, name, verses; the other counts fold out. While a
     word is searched it shows where the word stands, and leads to it. -->
<template>
  <v-navigation-drawer
    :model-value="store.getIndexDrawer"
    :width="width"
    location="end"
    :inert="!store.getIndexDrawer"
    disable-resize-watcher
    @update:model-value="store.setIndexDrawer($event)"
    @keydown.esc.stop="onEscape"
  >
    <div class="d-flex flex-column h-100">
      <div class="d-flex align-center ga-1 px-2 py-2">
        <v-text-field
          ref="field"
          v-model="typed"
          class="find flex-grow-1"
          :placeholder="t('ابحث عن سورة')"
          :aria-label="t('ابحث عن سورة')"
          variant="outlined"
          density="compact"
          hide-details
          clearable
          single-line
          autocomplete="off"
          enterkeyhint="go"
          @keydown.enter.prevent="typed?.trim() && rows[0] && pick(rows[0])"
        />
        <v-btn
          class="flex-shrink-0 px-2"
          height="40"
          :variant="isUnfolded ? 'tonal' : 'text'"
          :append-icon="isUnfolded === isEnglish ? 'mdi-chevron-left' : 'mdi-chevron-right'"
          :aria-expanded="isUnfolded"
          :title="t('الكلمات والحروف والموضع في المصحف')"
          @click="unfold"
        >
          {{ t("الأعداد") }}
        </v-btn>
      </div>

      <div v-if="followed" class="d-flex align-center ps-3 pe-1 pb-1 text-body-2">
        <span>{{ t("«{word}» في {n} سورة", { word: followed.name, n: followed.first.size }) }}</span>
        <v-btn
          class="ms-auto"
          icon="mdi-close"
          size="x-small"
          variant="text"
          :aria-label="t('كل السور')"
          :title="t('كل السور')"
          @click="ignored = followed.name"
        />
      </div>
      <p v-if="!rows.length" class="px-3 text-body-2">{{ t("لا سورة بهذا الاسم.") }}</p>
      <p v-else-if="found.isGuess" class="px-3 mb-1 text-body-2 text-medium-emphasis">{{ t("أقرب الأسماء:") }}</p>

      <div ref="body" class="rows flex-grow-1" :class="{ tight: isUnfolded && xs }">
        <table v-if="rows.length">
          <thead>
            <tr>
              <th v-for="column in columns" :key="column.key" :aria-sort="sorted.key === column.key ? (sorted.down ? 'descending' : 'ascending') : 'none'">
                <button type="button" :title="column.about" @click="sortBy(column.key)">
                  {{ column.title }}
                  <v-icon v-if="sorted.key === column.key && !isInOrder" size="14" :icon="sorted.down ? 'mdi-arrow-down' : 'mdi-arrow-up'" />
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="sura in rows"
              :key="sura.fileName"
              :class="{ active: isOpen(sura), pale: followed && !hitsIn(sura) }"
              @click="pick(sura)"
            >
              <td>{{ sura.number }}</td>
              <td>
                <button type="button" class="name" :aria-current="isOpen(sura) ? 'true' : undefined">{{ sura.suraName }}</button>
                <span v-if="followed && hitsIn(sura) && sura.number" class="hits" :title="t('الآيات: {n}', { n: hitsIn(sura) })">{{ hitsIn(sura) }}</span>
              </td>
              <td v-for="{ key } in columns.slice(2)" :key="key">{{ sura[key] }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </v-navigation-drawer>
</template>

<script setup>
import { computed, nextTick, ref, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useDisplay } from "vuetify"
import { isEnglish, t } from "@/i18n"
import { useBackCloses } from "@/hooks/useWayBack"
import { useStore, WHOLE_QURAN } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { useTarteelStore } from "@/stores/TarteelStore"
import { ALL_FORMS } from "@/utils/allForms"
import { matcherOf } from "@/utils/arabicUtils"
import { holds, placeOf } from "@/utils/looseText"
import { nearWords } from "@/utils/nearWords"
import { cleanSearch } from "@/utils/searchText"
import { writtenForm } from "@/utils/writtenForm"

const route = useRoute()
const router = useRouter()
const store = useStore()
const dataStore = useDataStore()
const tarteelStore = useTarteelStore()
const { xs, mobile, width: screen } = useDisplay()
// A narrow window has no room for it beside the text.
watch(mobile, (isNarrow) => isNarrow && store.setIndexDrawer(false))

const close = () => store.setIndexDrawer(false)
useBackCloses(() => mobile.value && store.getIndexDrawer, close, { onEscape: () => onEscape() })

// ---- The columns ----
const COLUMNS = [
  { key: "number", title: t("رقم") },
  { key: "suraName", title: t("السورة") },
  { key: "numberOfVerses", title: t("الآيات") },
  { key: "numberOfWords", title: t("كلمات") },
  { key: "numberOfLetters", title: t("حروف") },
  { key: "verseNumberToQuran", title: t("أول آية"), about: t("ترتيب أول آية من السورة في المصحف كله") },
]
const FOLDED = 3
// Open or folded, as the reader left it.
const isUnfolded = computed(() => !!store.userPreferences.indexCounts)
const columns = computed(() => (isUnfolded.value ? COLUMNS : COLUMNS.slice(0, FOLDED)))
const width = computed(() => (isUnfolded.value ? Math.min(500, screen.value - 12) : 280))
const unfold = () => {
  store.updatePreferences({ indexCounts: !isUnfolded.value })
  // Sorted by a column that is out of sight, the order would look like chance.
  if (!columns.value.some(({ key }) => key === sorted.value.key)) sorted.value = { key: "number", down: false }
  showActive()
}

// ---- The rows ----
const suras = computed(() =>
  dataStore.getQuranIndex.map((item) => ({ ...item, number: item.fileName === WHOLE_QURAN ? 0 : parseInt(item.fileName, 10) })),
)
const typed = ref("")
// A number, a place (2:255), a name in any spelling; else the nearest names, called so.
const found = computed(() => {
  const text = (typed.value || "").trim()
  if (!text) return { suras: suras.value }
  const place = placeOf(/^[\d٠-٩]+$/.test(text) ? `سورة ${text}` : text, dataStore.getQuranIndex, { isSuraMeant: true })
  const exact = place && suras.value.find(({ number }) => number === place.sura)
  if (place?.sure || place?.verse) return { suras: [exact], verse: place.verse }
  const name = cleanSearch(text).replace(/^سور[ةه]\s+/, "").trim()
  if (!name) return { suras: [] }
  const isWanted = holds(name)
  // One letter is the name of a sura (ق), or the first of one.
  const others = suras.value.filter((sura) =>
    sura !== exact && (name.length > 1 ? isWanted(sura.suraName) : sura.suraName.replace(/^ال/, "").startsWith(name)),
  )
  if (exact || others.length) return { suras: exact ? [exact, ...others] : others }
  const names = nearWords(name, suras.value.map(({ suraName }) => [suraName, 1])).words
  return { suras: names.map((near) => suras.value.find(({ suraName }) => suraName === near)), isGuess: true }
})

const sorted = ref({ key: "number", down: false })
const isInOrder = computed(() => sorted.value.key === "number" && !sorted.value.down)
const sortBy = (key) => {
  // Counts start with the largest: that is what one looks for.
  const isNew = sorted.value.key !== key
  sorted.value = { key, down: isNew ? !["number", "suraName"].includes(key) : !sorted.value.down }
  body.value?.scrollTo({ top: 0 })
}
const rows = computed(() => {
  const list = found.value.suras.filter(Boolean)
  if (typed.value?.trim() || isInOrder.value) return list
  const { key, down } = sorted.value
  const compare = key === "suraName" ? (a, b) => a.suraName.localeCompare(b.suraName, "ar") : (a, b) => a[key] - b[key]
  // The whole Quran is no sura: it stays on top.
  const [whole, ...own] = list
  return [whole, ...own.sort((a, b) => (down ? compare(b, a) : compare(a, b)))]
})

// ---- The word being followed: the form on screen, or the one marked in the sura ----
const ignored = ref("")
const versesOf = (word) => {
  for (const { results } of tarteelStore.getStoredTarteels) {
    const item = results?.find((form) => form.word === word || writtenForm(form) === word)
    if (item) return item.verses
  }
  const all = dataStore.getOneQuranFile
  const matcher = matcherOf(word, all)
  return all.filter(({ verseText }) => matcher.test(verseText))
}
const followed = computed(() => {
  if (!store.getIndexDrawer) return null
  let word = ""
  let verses = []
  if (route.name === "tarteel" && route.query.q) {
    const shown = tarteelStore.getSelectedRatl
    if (!shown) return null
    word = shown.word === ALL_FORMS ? tarteelStore.getSelectedTarteel?.wordRoot || route.query.q : writtenForm(shown)
    verses = shown.verses
  } else if (route.name === "sura") {
    word = (store.getTarget?.tarteel || "").trim()
    if (word) verses = versesOf(word)
  }
  if (!word || word === ignored.value) return null
  const first = new Map()
  const counts = new Map()
  for (const verse of verses) {
    if (!first.has(verse.fileName)) first.set(verse.fileName, verse)
    counts.set(verse.fileName, (counts.get(verse.fileName) || 0) + 1)
  }
  return { name: word, isRoot: route.name === "tarteel" && tarteelStore.getSelectedRatl?.word === ALL_FORMS, first, counts }
})
const hitsIn = ({ fileName }) => (fileName === WHOLE_QURAN ? 1 : followed.value?.counts.get(fileName) || 0)

const isOpen = ({ fileName }) => route.name === "sura" && fileName === store.getTarget.fileName

// ---- Going there ----
const pick = async (sura) => {
  const { verse } = found.value
  if (mobile.value) close()
  typed.value = ""
  const word = followed.value && !followed.value.isRoot ? { tarteel: followed.value.name } : {}
  if (!sura.number) return router.push({ name: "sura", params: { suraNumber: 0, verseIndex: 1 }, query: word })
  // To the first verse with the word, marked there; else to the beginning. The tab of
  // the sura stays the one the reader was on.
  const hit = followed.value?.first.get(sura.fileName)
  await router.push({
    name: "sura",
    params: { suraNumber: sura.number, verseIndex: verse || hit?.verseIndex || 1 },
    query: hit && !verse ? word : {},
  })
}

const onEscape = () => {
  if (typed.value) return (typed.value = "")
  close()
  document.getElementById("suras-toggle")?.focus()
}

// The open sura in sight whenever the list opens or the sura changes.
const body = ref(null)
const field = ref(null)
const showActive = async () => {
  await nextTick()
  const row = body.value?.querySelector("tr.active")
  if (row) body.value.scrollTo({ top: row.offsetTop - body.value.clientHeight / 3 })
}
const canHover = window.matchMedia("(hover: hover)").matches
watch(
  () => store.getIndexDrawer,
  async (isShown) => {
    if (!isShown) return
    await showActive()
    // On a touch screen this would open the keyboard over the list.
    if (canHover) field.value?.focus({ preventScroll: true })
  },
)
watch(() => store.getTarget.fileName, showActive)
</script>

<style scoped>
.find :deep(input) {
  /* Smaller, and an iPhone zooms the page when the field is touched. */
  font-size: 1rem;
}
.rows {
  min-height: 0;
  overflow: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
}
th {
  position: sticky;
  top: 0;
  z-index: 1;
  background: rgb(var(--v-theme-surface));
  font-size: 0.85rem;
  font-weight: 400;
}
th button {
  width: 100%;
  padding: 10px;
  text-align: start;
  white-space: nowrap;
}
td {
  padding: 10px;
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.1);
}
tbody tr {
  cursor: pointer;
}
tbody tr:hover {
  background: rgba(var(--v-theme-on-surface), 0.05);
}
tr.active {
  background: rgb(var(--v-theme-active-row));
}
tr.pale {
  opacity: 0.4;
}
.name {
  font-weight: 700;
}
.hits {
  margin-inline-start: 6px;
  padding: 1px 6px;
  border-radius: 9px;
  font-size: 0.75rem;
  color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.12);
}
/* All six columns on a phone. */
.tight td,
.tight th button {
  padding-inline: 4px;
  font-size: 0.8rem;
}
</style>
