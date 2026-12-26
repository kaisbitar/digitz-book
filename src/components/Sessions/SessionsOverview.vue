<!-- What the reader did over a week or a month, from the saved sessions. -->
<template>
  <section>
    <div class="d-flex flex-wrap align-center ga-2 mb-4">
      <v-btn-toggle v-model="length" mandatory density="compact" variant="outlined" color="primary" divided>
        <v-btn :value="7">{{ t("أسبوع") }}</v-btn>
        <v-btn :value="30">{{ t("شهر") }}</v-btn>
      </v-btn-toggle>
      <v-spacer />
      <div class="d-flex align-center">
        <v-btn
          :icon="isEnglish ? 'mdi-chevron-left' : 'mdi-chevron-right'"
          size="small"
          variant="text"
          :aria-label="t('الفترة السابقة')"
          @click="back++"
        />
        <span class="text-body-2" aria-live="polite">{{ range }}</span>
        <v-btn
          :icon="isEnglish ? 'mdi-chevron-right' : 'mdi-chevron-left'"
          size="small"
          variant="text"
          :disabled="back === 0"
          :aria-label="t('الفترة التالية')"
          @click="back--"
        />
      </div>
    </div>

    <p v-if="!data.sessions && !data.words.length && !data.suras.length" class="text-medium-emphasis">
      {{ t("لا توجد جلسات في هذه الفترة.") }}
    </p>

    <template v-else>
      <dl class="figures mb-6">
        <div v-for="figure in figures" :key="figure.label" class="border rounded pa-3">
          <dt class="text-caption text-medium-emphasis">{{ figure.label }}</dt>
          <dd class="text-h6">{{ figure.value }}</dd>
        </div>
      </dl>

      <h2 class="text-subtitle-1 mb-2">
        {{ t("وقتك مع القرآن") }}
        <span v-if="data.time" class="text-caption text-medium-emphasis">{{ t("أطول يوم: {time}", { time: duration(longest) }) }}</span>
      </h2>
      <ol class="chart mb-6">
        <li
          v-for="(day, i) in data.days"
          :key="day.date"
          class="day"
          tabindex="0"
          :aria-label="`${dayName(day.date, true)}: ${duration(day.time)}`"
        >
          <v-tooltip activator="parent" location="top">
            {{ dayName(day.date, true) }}: {{ duration(day.time) }}
          </v-tooltip>
          <div class="space">
            <div v-if="day.time" class="bar" :style="{ height: `${(day.time / longest) * 100}%` }" />
          </div>
          <span class="text-caption text-medium-emphasis label">
            {{ length === 7 || i % 7 === 1 ? dayName(day.date) : "" }}
          </span>
        </li>
      </ol>

      <h2 class="text-subtitle-1 mb-2">{{ t("كلمات بحثت عنها") }}</h2>
      <p v-if="!data.words.length" class="text-body-2 text-medium-emphasis mb-6">{{ t("لا شيء في هذه الفترة.") }}</p>
      <div v-else class="d-flex flex-wrap ga-2 mb-6">
        <v-chip
          v-for="item in data.words.slice(0, shownWords)"
          :key="item.word"
          variant="tonal"
          @click="openWord(item.word)"
        >
          <bdi>{{ item.word }}</bdi>
          <span v-if="item.n > 1" class="ms-2 text-caption">×{{ number(item.n) }}</span>
        </v-chip>
        <v-btn v-if="data.words.length > shownWords" variant="text" size="small" @click="shownWords = Infinity">
          {{ t("عرض الباقي ({n})", { n: number(data.words.length - shownWords) }) }}
        </v-btn>
      </div>

      <h2 class="text-subtitle-1 mb-2">{{ t("سور فتحتها") }}</h2>
      <p v-if="!data.suras.length" class="text-body-2 text-medium-emphasis">{{ t("لا شيء في هذه الفترة.") }}</p>
      <div v-else class="d-flex flex-wrap ga-2">
        <v-chip v-for="item in data.suras" :key="item.sura" variant="outlined" :to="`/sura/${item.sura}`">
          <bdi>{{ item.name || item.sura }}</bdi>
          <span class="ms-2 text-caption">{{ t("آيات فتحتها: {n}", { n: number(item.verses) }) }}</span>
        </v-chip>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, ref, watch } from "vue"
import { useRouter } from "vue-router"
import { useReturn } from "@/hooks/useWayBack"
import { isEnglish, t } from "@/i18n"
import { dateLocale, duration, number } from "@/sessions/format"
import { overview } from "@/sessions/rules.mjs"
import { useSessionStore } from "@/stores/sessionStore"
import { useTarteelStore } from "@/stores/TarteelStore"

const router = useRouter()
const sessions = useSessionStore()
const tarteel = useTarteelStore()

const length = ref(7)
// How many periods before the current one.
const back = ref(0)
const shownWords = ref(30)
useReturn("overview", { page: "sessions", state: { length, back, shownWords } })
watch(length, () => (back.value = 0))
watch([length, back], () => (shownWords.value = 30))

const data = computed(() => overview(sessions.sessions, { length: length.value, back: back.value }))
const longest = computed(() => Math.max(...data.value.days.map((day) => day.time), 1))

const figures = computed(() => [
  { label: t("الجلسات"), value: number(data.value.sessions) },
  { label: t("الوقت"), value: duration(data.value.time) },
  { label: t("كلمات بحثت عنها"), value: number(data.value.words.length) },
  { label: t("سور فتحتها"), value: number(data.value.suras.length) },
  { label: t("أسئلة للمساعد"), value: number(data.value.questions) },
])

const shortDate = (time) =>
  new Date(time).toLocaleDateString(dateLocale, { day: "numeric", month: "short" })
const range = computed(() => `${shortDate(data.value.from)} – ${shortDate(data.value.to)}`)
const dayName = (time, long = false) => {
  if (long) return new Date(time).toLocaleDateString(dateLocale, { weekday: "long", day: "numeric", month: "long" })
  if (length.value === 7) return new Date(time).toLocaleDateString(dateLocale, { weekday: "short" })
  return shortDate(time)
}

const openWord = (word) => tarteel.showSearch(router, { word })
</script>

<style scoped>
.figures {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 8px;
}
.figures dd {
  margin: 0;
}
.chart {
  display: flex;
  gap: 2px;
  padding: 0;
  list-style: none;
}
.day {
  flex: 1 1 0;
  min-width: 0;
}
.space {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  height: 120px;
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.2);
}
.bar {
  width: 100%;
  max-width: 28px;
  min-height: 3px;
  border-radius: 4px 4px 0 0;
  background: rgb(var(--v-theme-primary));
}
.day:hover .bar,
.day:focus-visible .bar {
  opacity: 0.75;
}
/* Dates of a month are wider than their day. */
.label {
  display: flex;
  justify-content: center;
  height: 24px;
  white-space: nowrap;
}
</style>
