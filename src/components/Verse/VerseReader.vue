<!-- A sura beside the assistant, open at the verse an answer points to: what else is on
     the screen stays as it is. For more there is the page of the sura. -->
<template>
  <section class="reader d-flex flex-column" :aria-label="title">
    <header class="d-flex align-center ga-1 ps-3 pe-1 py-1">
      <h2 class="text-subtitle-1 font-weight-bold text-truncate">{{ title }}</h2>
      <v-spacer />
      <v-btn size="small" variant="text" append-icon="mdi-open-in-app" :to="{ name: 'sura', params: { suraNumber: at.sura, verseIndex: at.from } }">
        {{ t("افتح السورة") }}
      </v-btn>
      <v-btn icon="mdi-close" size="small" variant="text" :aria-label="t('إغلاق')" :title="t('إغلاق')" @click="emit('close')" />
    </header>
    <v-divider />
    <div ref="body" class="text flex-grow-1 px-4 py-4" dir="rtl" lang="ar" tabindex="-1">
      <p v-if="verses.length && at.from > verses.length">{{ t("لا آية بهذا الرقم في هذه السورة.") }}</p>
      <template v-for="verse in verses" :key="verse.verseIndex">
        <span class="number" role="img" :aria-label="t('الآية {n}', { n: verse.verseIndex })">{{ verse.verseIndex }}</span>
        <span :class="{ meant: isMeant(verse) }" :data-verse="verse.verseIndex">{{ shownText(verse) }}</span>{{ " " }}
      </template>
    </div>
  </section>
</template>

<script setup>
import { computed, nextTick, ref, watch } from "vue"
import { t } from "@/i18n"
import { useDataStore } from "@/stores/dataStore"
import { suraTitle } from "@/utils/suraUtils"
import { shownText } from "@/utils/verseText"

const props = defineProps({ at: { type: Object, required: true } }) // { sura, from, to }
const emit = defineEmits(["close"])

const dataStore = useDataStore()
const verses = computed(() => dataStore.getOneQuranFile.filter(({ fileName }) => parseInt(fileName, 10) === props.at.sura))
const title = computed(() => (verses.value[0] ? suraTitle(verses.value[0].fileName.replace(/[0-9]/g, "")) : ""))
const isMeant = ({ verseIndex }) => +verseIndex >= props.at.from && +verseIndex <= props.at.to

const body = ref(null)
watch(
  () => [props.at.sura, props.at.from, verses.value.length],
  async ([sura], before) => {
    await nextTick()
    const verse = body.value?.querySelector(`[data-verse="${props.at.from}"]`)
    if (!verse) return
    // Not by what is on the screen: a window that is just opening is drawn smaller.
    const top = verse.offsetTop
    const goal = Math.max(0, top - body.value.clientHeight / 4)
    // The eye can follow over a page or two. Further on, or in another sura, it is simply there.
    const isNear = before?.[0] === sura && Math.abs(goal - body.value.scrollTop) < 2 * body.value.clientHeight
    body.value.scrollTo({ top: goal, behavior: isNear ? "smooth" : "auto" })
  },
  { immediate: true },
)
</script>

<style scoped>
.reader {
  min-height: 0;
  height: 100%;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  border-radius: 6px;
  background: rgb(var(--v-theme-surface));
}
.text {
  position: relative;
  overflow-y: auto;
  font-size: 1.25rem;
  line-height: 2.3;
  outline: none;
}
.meant {
  padding-block: 4px;
  border-radius: 4px;
  background: rgba(var(--v-theme-primary), 0.16);
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}
.number {
  display: inline-grid;
  place-items: center;
  min-width: 26px;
  height: 22px;
  margin-inline: 4px;
  padding-inline: 5px;
  border-radius: 11px;
  font-size: 0.75rem;
  line-height: 1;
  vertical-align: middle;
  background: rgb(var(--v-theme-count-key-item));
  color: rgb(var(--v-theme-surface));
}
</style>
