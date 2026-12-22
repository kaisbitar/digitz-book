<template>
  <!-- Zero height and sticky: it floats over the text without moving it. -->
  <div class="thread-anchor" @keydown.enter.stop>
    <v-card class="thread-bar d-flex align-center ga-1 px-2 py-1" elevation="6" rounded="pill">
      <span class="text-body-2 font-weight-bold px-2" aria-live="polite">
        {{ t(THREADS[thread.type].label) }} {{ t(THREADS[thread.type].names[thread.key]) }}
        <span class="text-caption text-medium-emphasis">
          {{ matches.length ? position : t("ليس في هذه السورة") }}
        </span>
      </span>
      <template v-if="matches.length">
        <v-btn
          icon="mdi-chevron-up"
          size="x-small"
          variant="text"
          :aria-label="t('الموضع السابق')"
          @click="step(-1)"
        />
        <v-btn
          icon="mdi-chevron-down"
          size="x-small"
          variant="text"
          :aria-label="t('الموضع التالي')"
          @click="step(1)"
        />
      </template>
      <v-btn
        class="d-none d-sm-inline-flex"
        size="small"
        variant="text"
        @click="emit('quran')"
      >
        {{ t('في القرآن كله') }}
      </v-btn>
      <v-btn
        class="d-sm-none"
        icon="mdi-book-search-outline"
        size="x-small"
        variant="text"
        :aria-label="t('في القرآن كله')"
        @click="emit('quran')"
      />
      <v-btn
        icon="mdi-close"
        size="x-small"
        variant="text"
        :aria-label="t('إنهاء التتبّع')"
        @click="emit('close')"
      />
    </v-card>
  </div>
</template>

<script setup>
import { isEnglish, t } from "@/i18n"
import { computed, ref, watch } from "vue"
import { threadMentions, THREADS } from "@/assets/contextMentions"

const props = defineProps({
  passages: { type: Array, required: true },
  thread: { type: Object, required: true },
})
const emit = defineEmits(["go-to-verse", "quran", "close"])

const matches = computed(() =>
  props.passages.flatMap((passage) => threadMentions(passage, props.thread)),
)
const current = ref(-1)
// Arabic counted nouns: one, two, 3–10 (plural), 11 and more (singular).
const counted = (n) => {
  if (isEnglish) return n === 1 ? "1 place" : `${n} places`
  if (n === 1) return "موضع واحد"
  if (n === 2) return "موضعان"
  return `${n} ${n <= 10 ? "مواضع" : "موضعًا"}`
}
const position = computed(() =>
  current.value < 0
    ? counted(matches.value.length)
    : t("{count} من {total}", { count: current.value + 1, total: matches.value.length }),
)
const step = (by) => {
  const count = matches.value.length
  current.value =
    current.value < 0 ? (by > 0 ? 0 : count - 1) : (current.value + by + count) % count
  emit("go-to-verse", matches.value[current.value].from)
}
watch(
  () => [props.thread, matches.value.length],
  () => (current.value = -1),
)
</script>

<style scoped>
.thread-anchor {
  position: sticky;
  bottom: 8px;
  height: 0;
  z-index: 4;
}

.thread-bar {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  max-width: 100%;
  width: max-content;
}

.thread-bar > span {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  min-width: 0;
}
</style>
