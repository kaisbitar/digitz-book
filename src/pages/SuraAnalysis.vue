<template>
  <v-container class="sura-analysis-page page-scroll py-4 pb-16" fluid>
      <v-row justify="center">
        <v-col cols="12" lg="10" xl="8">
          <!-- Header -->
          <div class="text-center mb-6">
            <h1
              class="text-h4 font-weight-bold mb-2"
              style="font-family: 'Almarai', sans-serif"
            >
              {{ t('تحليل سورة {name}', { name: suraName }) }}
            </h1>
            <p class="text-subtitle-1 text-medium-emphasis">
              {{ t('التحليل العددي الكامل للسورة') }}
            </p>
            <p class="text-body-2 text-medium-emphasis mx-auto" style="max-width: 620px">{{ t("قيمة الحرف ترتيبه بحسب كثرته في القرآن: الألف 1، وهي الأكثر، والظاء 28. ليست هذه حساب الجمّل. تُحسب أ إ آ ء ى ألفًا، وة هاءً، وؤ واوًا، وئ ياءً، ولا تُحسب الحركات.") }}</p>
            <div class="d-flex align-center justify-center ga-2 mt-4">
              <v-btn
                :icon="isEnglish ? 'mdi-chevron-left' : 'mdi-chevron-right'"
                size="small"
                variant="tonal"
                :disabled="suraNumber <= 1"
                :aria-label="t('السورة السابقة')"
                @click="choose(suraNumber - 1)"
              />
              <v-autocomplete
                :model-value="suraNumber"
                :items="suraList"
                :label="t('اختر السورة')"
                :custom-filter="matches"
                variant="outlined"
                density="compact"
                hide-details
                class="choice"
                @update:model-value="$event && choose($event)"
              />
              <v-btn
                :icon="isEnglish ? 'mdi-chevron-right' : 'mdi-chevron-left'"
                size="small"
                variant="tonal"
                :disabled="suraNumber >= 114"
                :aria-label="t('السورة التالية')"
                @click="choose(suraNumber + 1)"
              />
            </div>
          </div>

          <!-- Loading State -->
          <v-card v-if="isLoading" class="mb-6" elevation="2" rounded="lg">
            <v-card-text class="pa-6 text-center">
              <v-progress-circular
                indeterminate
                color="primary"
                size="64"
              />
              <p class="mt-4">{{ t('جاري تحميل البيانات...') }}</p>
            </v-card-text>
          </v-card>

          <template v-else>
            <!-- Sura Overview Stats -->
            <v-row class="mb-6">
              <v-col cols="6" sm="3">
                <v-card variant="tonal" color="primary" rounded="lg">
                  <v-card-text class="text-center pa-4">
                    <div class="text-h4 font-weight-bold">{{ suraNumber }}</div>
                    <div class="text-caption">{{ t('رقم السورة') }}</div>
                  </v-card-text>
                </v-card>
              </v-col>
              <v-col cols="6" sm="3">
                <v-card variant="tonal" color="secondary" rounded="lg">
                  <v-card-text class="text-center pa-4">
                    <div class="text-h4 font-weight-bold">
                      {{ suraVerses.length }}
                    </div>
                    <div class="text-caption">{{ t('عدد الآيات') }}</div>
                  </v-card-text>
                </v-card>
              </v-col>
              <v-col cols="6" sm="3">
                <v-card variant="tonal" color="success" rounded="lg">
                  <v-card-text class="text-center pa-4">
                    <div class="text-h4 font-weight-bold">
                      {{ totalWords }}
                    </div>
                    <div class="text-caption">{{ t('عدد الكلمات') }}</div>
                  </v-card-text>
                </v-card>
              </v-col>
              <v-col cols="6" sm="3">
                <v-card variant="tonal" color="warning" rounded="lg">
                  <v-card-text class="text-center pa-4">
                    <div class="text-h4 font-weight-bold">
                      {{ totalLetters }}
                    </div>
                    <div class="text-caption">{{ t('عدد الحروف') }}</div>
                  </v-card-text>
                </v-card>
              </v-col>
            </v-row>

            <!-- Total Sura Value -->
            <v-card class="mb-6" elevation="2" rounded="lg">
              <v-card-text class="pa-6">
                <div class="d-flex align-center justify-space-between">
                  <div>
                    <div class="text-overline text-medium-emphasis">
                      {{ t('القيمة العددية الإجمالية للسورة') }}
                    </div>
                    <div class="text-h3 font-weight-bold text-primary">
                      {{ totalSuraValue }}
                    </div>
                  </div>
                  <v-icon size="64" color="primary" class="opacity-30">
                    mdi-sigma
                  </v-icon>
                </div>
              </v-card-text>
            </v-card>

            <!-- Summary Card -->
            <v-card class="mb-6" elevation="2" rounded="lg">
              <v-card-title class="pa-4">
                <v-icon start color="primary">mdi-chart-box</v-icon>
                {{ t('ملخص القيم') }}
              </v-card-title>
              <v-divider />
              <v-card-text class="pa-4">
                <v-row>
                  <v-col cols="12">
                    <v-table density="compact">
                      <thead>
                        <tr>
                          <th colspan="2" class="text-center text-primary">
                            {{ t('إحصائيات عامة') }}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>{{ t('عدد الكلمات الفريدة') }}</td>
                          <td class="text-left font-weight-bold">
                            {{ uniqueWordsCount }}
                          </td>
                        </tr>
                        <tr>
                          <td>{{ t('أعلى قيمة كلمة') }}</td>
                          <td class="text-left font-weight-bold">
                            {{ highestWordValue?.word }} ({{ highestWordValue?.value }})
                          </td>
                        </tr>
                        <tr>
                          <td>{{ t('أدنى قيمة كلمة') }}</td>
                          <td class="text-left font-weight-bold">
                            {{ lowestWordValue?.word }} ({{ lowestWordValue?.value }})
                          </td>
                        </tr>
                        <tr>
                          <td>{{ t('متوسط قيمة الكلمة') }}</td>
                          <td class="text-left font-weight-bold">
                            {{ averageWordValue }}
                          </td>
                        </tr>
                      </tbody>
                    </v-table>
                  </v-col>
                </v-row>
              </v-card-text>
            </v-card>

            <!-- Tabs for different views -->
            <v-tabs v-model="activeTab" :grow="$vuetify.display.xs" align-tabs="center" color="primary" class="mb-4 analysis-tabs">
              <v-tab value="verses">
                <v-icon v-if="!$vuetify.display.xs" start>mdi-format-list-numbered</v-icon>
                {{ t('الآيات') }}
              </v-tab>
              <v-tab value="words">
                <v-icon v-if="!$vuetify.display.xs" start>mdi-alphabetical</v-icon>
                {{ t('الكلمات') }}
              </v-tab>
              <v-tab value="letters">
                <v-icon v-if="!$vuetify.display.xs" start>mdi-alpha-a-box</v-icon>
                {{ t('الحروف') }}
              </v-tab>
              <v-tab value="matching">
                <v-icon v-if="!$vuetify.display.xs" start>mdi-equal</v-icon>
                {{ t('المتساويات') }}
              </v-tab>
            </v-tabs>

            <v-window v-model="activeTab">
              <!-- Verses Tab -->
              <v-window-item value="verses">
                <v-card elevation="2" rounded="lg">
                  <v-card-title class="pa-4">
                    <v-icon start color="primary">mdi-format-list-numbered</v-icon>
                    {{ t('تحليل الآيات') }}
                  </v-card-title>
                  <v-divider />
                  <v-data-table
                    :headers="verseHeaders"
                    :items="versesAnalysis"
                    :items-per-page="25"
                    hover
                    class="sura-analysis-table"
                  >
                    <template v-slot:item.verseIndex="{ item }">
                      <v-chip color="primary" variant="flat" size="small" :to="linkTo(item)" :aria-label="t('الآية {n}', { n: item.verseIndex })">
                        {{ item.verseIndex }}
                      </v-chip>
                    </template>
                    <template v-slot:item.verseText="{ item }">
                      <div class="text-body-1 py-2" dir="rtl">
                        {{ item.verseText }}
                        <span v-if="$vuetify.display.xs" class="d-block text-caption text-medium-emphasis">{{ counted(item.wordCount, "word") }} · {{ counted(item.letterCount, "letter") }}</span>
                      </div>
                    </template>
                    <template v-slot:item.value="{ item }">
                      <v-chip color="success" variant="tonal" size="large">
                        <span class="font-weight-bold">{{ item.value }}</span>
                      </v-chip>
                    </template>
                  </v-data-table>
                </v-card>
              </v-window-item>

              <!-- Words Tab -->
              <v-window-item value="words">
                <v-card elevation="2" rounded="lg">
                  <v-card-title class="d-flex align-center pa-4">
                    <v-icon start color="primary">mdi-alphabetical</v-icon>
                    {{ t('تحليل الكلمات') }}
                    <v-spacer />
                    <v-text-field
                      v-model="wordSearch"
                      prepend-inner-icon="mdi-magnify"
                      :label="t('ابحث عن كلمة...')"
                      variant="outlined"
                      density="compact"
                      hide-details
                      clearable
                      style="max-width: 300px"
                      dir="rtl"
                    />
                  </v-card-title>
                  <v-divider />
                  <v-data-table
                    :headers="wordHeaders"
                    :items="filteredWordsAnalysis"
                    :items-per-page="20"
                    :height="500"
                    fixed-header
                    hover
                    class="sura-analysis-table"
                  >
                    <template v-slot:item.verseIndex="{ item }">
                      <v-chip color="primary" variant="outlined" size="x-small" :to="linkTo(item)" :aria-label="t('الآية {n}', { n: item.verseIndex })">
                        {{ item.verseIndex }}
                      </v-chip>
                    </template>
                    <template v-slot:item.word="{ item }">
                      <span class="text-h6">{{ item.word }}</span>
                      <!-- The numbers belong to the copy made for counting, which lacks some hamzas. -->
                      <span v-if="item.isShorter" class="d-block text-caption text-medium-emphasis">{{ t("يُحسب: {word}", { word: item.counted }) }}</span>
                    </template>
                    <template v-slot:item.value="{ item }">
                      <v-chip color="success" variant="tonal">
                        {{ item.value }}
                      </v-chip>
                    </template>
                    <template v-slot:item.letterCount="{ item }">
                      {{ item.letterCount }}
                    </template>
                  </v-data-table>
                </v-card>
              </v-window-item>

              <!-- Letters Tab -->
              <v-window-item value="letters">
                <v-card elevation="2" rounded="lg">
                  <v-card-title class="pa-4">
                    <v-icon start color="primary">mdi-alpha-a-box</v-icon>
                    {{ t('تحليل الحروف') }}
                  </v-card-title>
                  <v-divider />
                  <v-card-text class="pa-4">
                    <v-row>
                      <v-col
                        v-for="(item, index) in lettersAnalysis"
                        :key="index"
                        cols="6"
                        sm="4"
                        md="3"
                        lg="2"
                      >
                        <v-card variant="outlined" rounded="lg" class="pa-3">
                          <div class="text-center">
                            <div class="text-h3 text-primary mb-2">
                              {{ item.letter }}
                            </div>
                            <v-divider class="mb-2" />
                            <div class="d-flex justify-space-between text-caption">
                              <span>{{ t('القيمة:') }}</span>
                              <span class="font-weight-bold">{{ item.value }}</span>
                            </div>
                            <div class="d-flex justify-space-between text-caption">
                              <span>{{ t('التكرار:') }}</span>
                              <span class="font-weight-bold">{{ item.count }}</span>
                            </div>
                            <v-divider class="my-2" />
                            <div class="d-flex justify-space-between">
                              <span class="text-caption">{{ t('المجموع:') }}</span>
                              <v-chip color="primary" variant="flat" size="x-small">
                                {{ item.total }}
                              </v-chip>
                            </div>
                          </div>
                        </v-card>
                      </v-col>
                    </v-row>
                  </v-card-text>
                </v-card>
              </v-window-item>

              <!-- Matching Values Tab -->
              <v-window-item value="matching">
                <v-card elevation="2" rounded="lg">
                  <v-card-title class="pa-4">
                    <v-icon start color="primary">mdi-equal</v-icon>
                    {{ t('الكلمات والآيات المتساوية في القيمة') }}
                  </v-card-title>
                  <v-divider />
                  <v-card-text class="pa-4">
                    <template v-if="matchingValues.length > 0">
                      <v-expansion-panels variant="accordion">
                        <v-expansion-panel
                          v-for="(group, index) in matchingValues"
                          :key="index"
                        >
                          <v-expansion-panel-title>
                            <div class="d-flex align-center ga-3">
                              <v-chip color="primary" variant="flat">
                                {{ t('القيمة:') }} {{ group.value }}
                              </v-chip>
                              <span class="text-body-2">
                                {{ t('{n} عناصر متساوية', { n: group.items.length }) }}
                              </span>
                            </div>
                          </v-expansion-panel-title>
                          <v-expansion-panel-text>
                            <v-list density="compact">
                              <v-list-item
                                v-for="(item, idx) in group.items"
                                :key="idx"
                                :to="linkTo({ verseIndex: item.verses[0] })"
                              >
                                <template v-slot:prepend>
                                  <v-chip
                                    :color="item.type === 'verse' ? 'secondary' : 'success'"
                                    variant="tonal"
                                    size="x-small"
                                    class="me-2"
                                  >
                                    {{ item.type === 'verse' ? t('آية') : t('كلمة') }}
                                  </v-chip>
                                </template>
                                <v-list-item-title>
                                  <span lang="ar" dir="rtl">{{ item.text }}</span>
                                  <span v-if="item.count > 1" class="text-caption text-medium-emphasis"> ×{{ item.count }}</span>
                                </v-list-item-title>
                                <v-list-item-subtitle>{{ t('آية') }} {{ versesOf(item) }}</v-list-item-subtitle>
                              </v-list-item>
                            </v-list>
                          </v-expansion-panel-text>
                        </v-expansion-panel>
                      </v-expansion-panels>
                    </template>
                    <template v-else>
                      <div class="text-center pa-8 text-medium-emphasis">
                        <v-icon size="64" class="mb-4">mdi-information-outline</v-icon>
                        <p>{{ t('لا توجد عناصر متساوية في القيمة') }}</p>
                      </div>
                    </template>
                  </v-card-text>
                </v-card>
              </v-window-item>
            </v-window>

          </template>
        </v-col>
      </v-row>
    </v-container>
</template>

<script setup>
import { holds } from "@/utils/looseText"
import { comma, isEnglish, t } from "@/i18n"
import { counted } from "@/utils/counted"
import { shownText } from "@/utils/verseText"
import { ref, computed, onMounted, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useDisplay } from "vuetify"
import { useReturn } from "@/hooks/useWayBack"
import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { baseLetter as getBaseChar, calculateValue, letterValues } from "@/mixins/counting"

const route = useRoute()
const dataStore = useDataStore()

// State
const isLoading = ref(true)
const activeTab = ref("verses")
const wordSearch = ref("")
const suraVerses = ref([])
const suraName = ref("")
const suraNumber = ref(0)

// The address names the sura; without one, the sura the reader was last in.
const router = useRouter()
const store = useStore()
const suraList = computed(() =>
  dataStore.getQuranIndex.slice(1).map((item, at) => ({ value: at + 1, title: `${at + 1}. ${item.suraName}` })),
)
const matches = (title, typed) => holds(typed)(title) || title.startsWith(`${typed.trim()}.`)
const choose = (number) => router.push({ name: "sura-analysis", params: { suraNumber: number } })
useReturn("analysis", { page: "sura-analysis", state: { activeTab, wordSearch } })


// Table headers
const { xs } = useDisplay()
const linkTo = ({ verseIndex }) => ({ name: "sura", params: { suraNumber: suraNumber.value, verseIndex } })
// On a phone only what the page is about; the rest stands under the verse.
const verseHeaders = computed(() => ALL_HEADERS.filter(({ key }) => !xs.value || !["wordCount", "letterCount"].includes(key)))
const ALL_HEADERS = [
  { title: t("رقم الآية"), key: "verseIndex", width: "100px", align: "center" },
  { title: t("نص الآية"), key: "verseText", sortable: false, align: isEnglish ? "end" : "start" },
  { title: t("الكلمات"), key: "wordCount", width: "100px", align: "center" },
  { title: t("الحروف"), key: "letterCount", width: "100px", align: "center" },
  { title: t("القيمة"), key: "value", width: "120px", align: "center" },
]

const wordHeaders = computed(() => WORD_HEADERS.filter(({ key }) => !xs.value || key !== "position"))
const WORD_HEADERS = [
  { title: t("آية"), key: "verseIndex", width: "80px", align: "center" },
  { title: t("الكلمة"), key: "word", width: "150px" },
  { title: t("الحروف"), key: "letterCount", width: "80px", align: "center" },
  { title: t("القيمة"), key: "value", width: "100px", align: "center" },
  { title: t("الموقع"), key: "position", width: "80px", align: "center" },
]

// Computed properties
const totalWords = computed(() =>
  suraVerses.value.reduce(
    (sum, v) => sum + v.verseText.split(/\s+/).filter(Boolean).length,
    0
  )
)

const totalLetters = computed(() =>
  suraVerses.value.reduce((sum, v) => {
    const clean = v.verseText.replace(
      /[\u064B-\u0652\u0670\u0656-\u065F\u0610-\u061A\u06D6-\u06ED\s]/g,
      ""
    )
    return sum + clean.length
  }, 0)
)

const totalSuraValue = computed(() =>
  versesAnalysis.value.reduce((sum, v) => sum + v.value, 0)
)

const versesAnalysis = computed(() =>
  suraVerses.value.map((verse) => {
    const cleanText = verse.verseText.replace(
      /[\u064B-\u0652\u0670\u0656-\u065F\u0610-\u061A\u06D6-\u06ED]/g,
      ""
    )
    return {
      verseIndex: verse.verseIndex,
      verseText: verse.verseText,
      wordCount: verse.verseText.split(/\s+/).filter(Boolean).length,
      letterCount: cleanText.replace(/\s/g, "").length,
      value: calculateValue(verse.verseText),
    }
  })
)

const wordsAnalysis = computed(() => {
  const words = []
  suraVerses.value.forEach((verse) => {
    const cleanText = verse.verseText.replace(
      /[\u064B-\u0652\u0670\u0656-\u065F\u0610-\u061A\u06D6-\u06ED]/g,
      ""
    )
    const verseWords = cleanText.split(/\s+/).filter(Boolean)
    // Counted by its letters, shown as it is written.
    const written = shownText(verse).trim().split(/\s+/)
    verseWords.forEach((word, idx) => {
      words.push({
        verseIndex: verse.verseIndex,
        word: written[idx] || word,
        counted: word,
        isShorter: calculateValue(written[idx] || word) !== calculateValue(word),
        letterCount: word.length,
        value: calculateValue(word),
        position: idx + 1,
      })
    })
  })
  return words
})

const filteredWordsAnalysis = computed(() => {
  if (!wordSearch.value) return wordsAnalysis.value
  const isWanted = holds(wordSearch.value)
  return wordsAnalysis.value.filter((w) => isWanted(w.word))
})

const lettersAnalysis = computed(() => {
  const letterCounts = {}

  suraVerses.value.forEach((verse) => {
    const cleanText = verse.verseText.replace(
      /[\u064B-\u0652\u0670\u0656-\u065F\u0610-\u061A\u06D6-\u06ED\s]/g,
      ""
    )
    for (const char of cleanText) {
      const baseChar = getBaseChar(char)
      if (letterValues[baseChar]) {
        if (!letterCounts[baseChar]) {
          letterCounts[baseChar] = {
            letter: baseChar,
            value: letterValues[baseChar],
            count: 0,
          }
        }
        letterCounts[baseChar].count++
      }
    }
  })

  return Object.values(letterCounts)
    .map((item) => ({
      ...item,
      total: item.value * item.count,
    }))
    .sort((a, b) => b.count - a.count)
})

// Different words and verses of the same value. The same word again is no finding: it
// stands once, with how often and where.
const matchingValues = computed(() => {
  const groups = new Map()
  const add = (type, value, key, text, verseIndex) => {
    if (!groups.has(value)) groups.set(value, new Map())
    const group = groups.get(value)
    const known = group.get(`${type}:${key}`)
    if (known) {
      known.count++
      if (!known.verses.includes(verseIndex)) known.verses.push(verseIndex)
    } else group.set(`${type}:${key}`, { type, text, count: 1, verses: [verseIndex] })
  }
  versesAnalysis.value.forEach((verse) => add("verse", verse.value, verse.verseText, verse.verseText, verse.verseIndex))
  wordsAnalysis.value.forEach((word) => add("word", word.value, word.counted, word.word, word.verseIndex))
  return [...groups]
    .filter(([, group]) => group.size > 1)
    .map(([value, group]) => ({ value, items: [...group.values()].sort((a, b) => b.count - a.count) }))
    .sort((a, b) => b.items.length - a.items.length)
})
const MOST_VERSES = 6
const versesOf = ({ verses }) =>
  verses.slice(0, MOST_VERSES).join(comma) + (verses.length > MOST_VERSES ? ` +${verses.length - MOST_VERSES}` : "")

const uniqueWordsCount = computed(() => {
  const unique = new Set(wordsAnalysis.value.map((w) => w.counted))
  return unique.size
})

const highestWordValue = computed(() => {
  if (!wordsAnalysis.value.length) return null
  return wordsAnalysis.value.reduce((max, w) =>
    w.value > max.value ? w : max
  )
})

const lowestWordValue = computed(() => {
  if (!wordsAnalysis.value.length) return null
  return wordsAnalysis.value.reduce((min, w) =>
    w.value < min.value ? w : min
  )
})

const averageWordValue = computed(() => {
  if (!wordsAnalysis.value.length) return 0
  const sum = wordsAnalysis.value.reduce((s, w) => s + w.value, 0)
  return Math.round(sum / wordsAnalysis.value.length)
})

// Methods
const loadSuraData = async () => {
  isLoading.value = true

  await dataStore.getQuranData()

  const quranIndex = dataStore.QuranIndex
  const allVerses = dataStore.oneQuranFile

  if (!quranIndex?.length || !allVerses?.length) {
    isLoading.value = false
    return
  }

  const asked = parseInt(route.params.suraNumber) || Number(store.getLastRead?.sura)
  const suraNum = asked > 0 && quranIndex[asked] ? asked : 1
  suraNumber.value = suraNum

  // Find sura info
  const suraInfo = quranIndex[suraNum]
  if (!suraInfo) {
    isLoading.value = false
    return
  }

  suraName.value = suraInfo.fileName.replace(/[0-9]/g, "")

  // Get verses for this sura
  const startIndex = suraInfo.verseNumberToQuran - 1
  const endIndex = startIndex + suraInfo.numberOfVerses

  suraVerses.value = allVerses.slice(startIndex, endIndex)

  isLoading.value = false
}

// Watch for route changes
watch(
  () => route.params.suraNumber,
  () => {
    loadSuraData()
  }
)

onMounted(() => {
  loadSuraData()
})
</script>

<style>
.sura-analysis-table .v-data-table__td {
  font-family: "Almarai", sans-serif;
}

.bg-primary-lighten-5 {
  background-color: rgba(var(--v-theme-primary), 0.1);
}

.sura-analysis-page .choice {
  flex: 0 1 280px;
}
@media (max-width: 600px) {
  .analysis-tabs .v-tab {
    min-width: 0;
    padding-inline: 10px;
  }
}
</style>

