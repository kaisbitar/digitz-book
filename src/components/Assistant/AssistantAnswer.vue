<!--
  One answer. The model only points to verses; their names and text here come
  from the app's own data, never from the model.
-->
<template>
  <div class="answer">
    <div class="d-flex align-start text-caption text-medium-emphasis mb-2">
      <span>
        <v-icon size="small" class="me-1">mdi-creation-outline</v-icon>
        {{ t("نص كتبه الذكاء الاصطناعي، وقد يخطئ. تحقّق من الآيات والمصادر.") }}
      </span>
      <v-btn
        class="ms-auto"
        :icon="isCopied ? 'mdi-check' : 'mdi-content-copy'"
        size="x-small"
        variant="text"
        :aria-label="isCopied ? t('تم النسخ') : t('انسخ الجواب')"
        :title="t('انسخ الجواب')"
        @click="copy"
      />
    </div>

    <div ref="words" class="words" dir="auto">
      <template v-for="(segment, i) in segments" :key="i">
        <router-link
          v-if="segment.type === 'ref'"
          class="ref"
          :to="linkTo(segment)"
        >
          {{ segment.name }}{{ " " }}<bdi dir="ltr">{{ placeOf(segment) }}</bdi>
        </router-link>
        <a
          v-else-if="segment.type === 'link'"
          :href="segment.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ segment.text }}
        </a>
        <template v-else>{{ segment.text }}</template>
      </template>
    </div>

    <template v-if="cited.length">
      <div class="text-caption text-medium-emphasis mt-3 mb-1">
        {{ t("الآيات التي يستند إليها الجواب") }}
      </div>
      <router-link
        v-for="verse in cited"
        :key="verse.ref"
        class="verse"
        :to="linkTo(verse)"
      >
        <span class="arabic" dir="rtl" lang="ar">{{ verse.text }}</span>
        <span class="text-caption text-medium-emphasis d-block">{{ verse.name }} <bdi dir="ltr">{{ verse.ref }}</bdi></span>
      </router-link>
    </template>

    <template v-if="sources.length">
      <div class="text-caption text-medium-emphasis mt-3 mb-1">
        {{ t("صفحات من خارج النص اطّلع عليها المساعد") }}
      </div>
      <ul class="sources">
        <li v-for="source in sources" :key="source.url" dir="auto">
          <a :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.title }}</a>
        </li>
      </ul>
    </template>
  </div>
</template>

<script setup>
import { computed, ref } from "vue"
import { t } from "@/i18n"
import { useDataStore } from "@/stores/dataStore"
import { answerSegments } from "@/utils/answerSegments"
import { shownText } from "@/utils/verseText"

// A long range is linked but not spelled out here.
const MAX_VERSES = 10

const props = defineProps({
  content: { type: String, default: "" },
  sources: { type: Array, default: () => [] },
})

const dataStore = useDataStore()
const verses = computed(
  () =>
    new Map(
      dataStore.getOneQuranFile.map((v) => [`${parseInt(v.fileName, 10)}:${v.verseIndex}`, v]),
    ),
)

const segments = computed(() =>
  answerSegments(props.content).map((segment) =>
    segment.type === "ref" ? { ...segment, name: suraName(segment.sura, segment.from) } : segment,
  ),
)

const suraName = (sura, from) =>
  verses.value.get(`${sura}:${from}`)?.fileName.replace(/[0-9]/g, "") || ""

const placeOf = ({ sura, from, to }) => `${sura}:${from}${to > from ? `-${to}` : ""}`

// The words of the assistant, with its note that an AI wrote them.
const words = ref(null)
const isCopied = ref(false)
const copy = async () => {
  const text = `${words.value.innerText.trim()}\n\n${t("كتبه مساعد رُسُل بالذكاء الاصطناعي، وقد يخطئ.")}`
  await navigator.clipboard?.writeText(text).then(
    () => (isCopied.value = true),
    () => {},
  )
  setTimeout(() => (isCopied.value = false), 2000)
}

const linkTo = ({ sura, from }) => ({
  name: "sura",
  params: { suraNumber: sura, verseIndex: from },
})

const cited = computed(() => {
  const found = new Map()
  for (const segment of segments.value) {
    if (segment.type !== "ref" || segment.to - segment.from >= MAX_VERSES) continue
    for (let verse = segment.from; verse <= segment.to; verse++) {
      const ref = `${segment.sura}:${verse}`
      const item = verses.value.get(ref)
      if (!item) continue
      found.set(ref, {
        ref,
        sura: segment.sura,
        from: verse,
        text: shownText(item),
        name: suraName(segment.sura, verse),
      })
    }
  }
  return [...found.values()]
})
</script>

<style scoped>
.answer {
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  border-radius: 12px;
  padding: 10px 14px;
  overflow-wrap: anywhere;
}
.words {
  white-space: pre-wrap;
  line-height: 1.9;
}
a,
.ref {
  color: rgb(var(--v-theme-primary));
}
.ref {
  white-space: nowrap;
}
.verse {
  display: block;
  color: inherit;
  text-decoration: none;
  padding: 6px 8px;
  border-radius: 8px;
}
.verse:hover,
.verse:focus-visible {
  background: rgb(var(--v-theme-active-row));
}
.verse .arabic {
  display: block;
  line-height: 2;
}
.sources {
  padding-inline-start: 18px;
  font-size: 0.875rem;
}
</style>
