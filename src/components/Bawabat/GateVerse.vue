<!-- One verse of a gate, in full, with where it stands: its passage, what leads to its
     closing, and the verses before and after it. -->
<template>
  <article class="verse py-4">
    <div class="d-flex align-center flex-wrap where">
      <h3 class="text-body-2 font-weight-bold" dir="rtl">{{ verse.suraName }} {{ verse.ref }}</h3>
      <span v-if="passage" class="text-caption passage" dir="rtl" lang="ar">
        <v-icon icon="mdi-circle" size="8" :color="passage.color" />
        {{ passage.title }}
      </span>
      <slot name="tag" />
      <v-btn
        class="ms-auto"
        size="small"
        variant="text"
        icon="mdi-book-open-outline"
        :aria-label="t('افتح {place} في السورة', { place: `${verse.suraName} ${verse.verseIndex}` })"
        :title="t('اقرأها في السورة')"
        :to="{ name: 'sura', params: { suraNumber: verse.sura, verseIndex: verse.verseIndex } }"
      />
    </div>

    <p v-for="line in before" :key="line.ref" class="near-verse" dir="rtl" lang="ar">
      <span class="number">{{ line.verseIndex }}</span> {{ line.text }}
    </p>
    <!-- Colour only: the words keep their place and shape. -->
    <p class="gate-text" dir="rtl" lang="ar" :data-ref="verse.ref"><span v-for="(piece, at) in pieces" :key="at" :class="piece.kind">{{ piece.text }}</span></p>
    <p v-for="line in after" :key="line.ref" class="near-verse" dir="rtl" lang="ar">
      <span class="number">{{ line.verseIndex }}</span> {{ line.text }}
    </p>

    <p v-if="verse.note.about" class="about" dir="rtl" lang="ar">{{ verse.note.about }}</p>
    <p v-if="verse.note.by" class="text-caption text-medium-emphasis" dir="rtl" lang="ar">
      <v-icon icon="mdi-account-voice" size="14" class="me-1" />{{ verse.note.by }}
    </p>
    <p v-if="isOpen && verse.note.open" class="about" dir="rtl" lang="ar">
      <v-icon icon="mdi-help-circle-outline" size="16" class="me-1" />{{ verse.note.open }}
    </p>

    <div class="d-flex flex-wrap ga-1">
      <v-btn
        size="small"
        variant="text"
        class="px-1"
        :prepend-icon="isOpen ? 'mdi-chevron-up' : 'mdi-chevron-down'"
        :aria-expanded="isOpen"
        @click="emit('update:isOpen', !isOpen)"
      >
        {{ isOpen ? t("أخفِ ما حولها") : t("ما قبلها وما بعدها") }}
      </v-btn>
      <v-btn v-if="isOpen && canGrow" size="small" variant="text" class="px-1" @click="reach += STEP">
        {{ t("المزيد من السياق") }}
      </v-btn>
    </div>
  </article>
</template>

<script setup>
import { computed, ref } from "vue"
import { t } from "@/i18n"
import { piecesOf } from "@/utils/gates"
import { shownText } from "@/utils/verseText"

const props = defineProps({
  verse: { type: Object, required: true },
  // { from, to, title, color } of the passage it stands in.
  passage: { type: Object, default: null },
  // Finds a verse of the Quran: (sura, verse) => verse.
  verseAt: { type: Function, required: true },
  isMarked: { type: Function, default: undefined },
  isOpen: { type: Boolean, default: false },
})
const emit = defineEmits(["update:isOpen"])

const pieces = computed(() => piecesOf(props.verse, props.isMarked))

// The whole passage when it is short; else what stands nearest, and more on demand.
const STEP = 4
const reach = ref(0)
const bounds = computed(() => {
  const { verseIndex: at } = props.verse
  const { from = at, to = at } = props.passage || {}
  return {
    // One verse more on each side: where the passage comes from and goes to.
    first: Math.max(1, Math.max(from - 1, at - 3) - reach.value),
    last: Math.min(Math.max(to, at + 1), at + 2) + reach.value,
  }
})
const lines = (from, to) => {
  const found = []
  for (let at = from; at <= to; at++) {
    const verse = props.verseAt(props.verse.sura, at)
    if (verse) found.push({ ref: `${props.verse.sura}:${at}`, verseIndex: at, text: shownText(verse) })
  }
  return found
}
// A verse that is nothing but its closing says little alone: the one before it is shown.
const isAllClosing = computed(() => props.verse.close === 0 && props.verse.names < props.verse.words.length)
const before = computed(() => {
  const at = props.verse.verseIndex
  if (props.isOpen) return lines(bounds.value.first, at - 1)
  return isAllClosing.value && at > 1 ? lines(at - 1, at - 1) : []
})
const after = computed(() => (props.isOpen ? lines(props.verse.verseIndex + 1, bounds.value.last) : []))
const canGrow = computed(
  () =>
    bounds.value.first > 1 || !!props.verseAt(props.verse.sura, bounds.value.last + 1),
)
</script>

<style scoped>
.verse {
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.1);
}
.where {
  gap: 2px 12px;
}
.passage {
  opacity: 0.75;
}
p {
  margin: 0;
}
.gate-text {
  font-size: 1.35rem;
  line-height: 2.1;
  cursor: pointer;
}
.near-verse {
  font-size: 1.1rem;
  line-height: 2;
  opacity: 0.6;
}
.number {
  display: inline-block;
  min-width: 26px;
  padding-inline: 6px;
  border-radius: 10px;
  text-align: center;
  font-size: 0.75rem;
  line-height: 1.6;
  background: rgba(var(--v-theme-on-surface), 0.12);
}
.about {
  font-size: 0.95rem;
  line-height: 1.8;
  opacity: 0.8;
}
.lead {
  background: rgba(var(--v-theme-secondary), 0.13);
}
.closing {
  background: rgba(var(--v-theme-primary), 0.1);
}
.names {
  background: rgba(var(--v-theme-primary), 0.26);
}
.marked {
  color: rgb(var(--v-theme-on-match));
  background: rgb(var(--v-theme-match));
}
</style>
