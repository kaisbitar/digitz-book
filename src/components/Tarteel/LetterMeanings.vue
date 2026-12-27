<!-- The letters of a root, one under the other: what each does in this place, drawn and said,
     and how the breath forms it. -->
<template>
  <div v-if="letters.length" class="letter-meanings">
    <ol class="letters" dir="rtl" lang="ar">
      <li v-for="(item, i) in letters" :key="i">
        <div class="letter">
          <span class="sign">{{ item.letter }}</span>
          <span>{{ item.name }}</span>
          <span v-if="isRoot">{{ PLACES[item.place] }}</span>
        </div>
        <div class="here">
          <LetterDrawing v-if="isRoot" :letter="item.key" :place="item.place" />
          <p class="said">{{ isRoot ? item.text : item.meaning }}</p>
          <!-- Said once is enough for a letter that comes twice. -->
          <p v-if="isRoot && !item.isAgain" class="small">عمومًا: {{ item.short }}</p>
        </div>
        <p v-if="!item.isAgain" class="breath small">
          <strong>النَّفَس: {{ LETTER_SOUNDS[item.key].where }}</strong><br />
          {{ LETTER_SOUNDS[item.key].air }}
        </p>
      </li>
    </ol>
    <p class="text-caption text-medium-emphasis mt-3 mb-0" :dir="isEnglish ? 'ltr' : 'rtl'">
      <template v-if="isRoot">{{ t("الخط يصوّر النص الذي تحته، ويُقرأ من اليمين إلى اليسار.") }}</template>
      {{ t("مسودة لم تُراجع: قراءة في معاني الحروف، وليست حكمًا معجميًا.") }}
      <router-link to="/letters">{{ t("كل الحروف في مواضعها") }}</router-link>
    </p>
  </div>
</template>

<script setup>
import { computed } from "vue"
import { isEnglish, t } from "@/i18n"
import { lettersByPlace } from "@/assets/letterMeanings"
import { LETTER_SOUNDS } from "@/assets/letterSounds"
import LetterDrawing from "@/components/Tarteel/LetterDrawing.vue"

const props = defineProps({
  // A root, or a word that has none: then the letters have no place in a root.
  root: { type: String, default: "" },
  isRoot: { type: Boolean, default: true },
})
const PLACES = ["أول الجذر", "وسطه", "آخره"]
const letters = computed(() => lettersByPlace(props.root))
</script>

<style scoped>
.letter-meanings {
  container-type: inline-size;
}
.letters {
  padding: 0;
  list-style: none;
}
.letters li {
  display: grid;
  grid-template-columns: 64px 1fr;
  gap: 4px 12px;
  padding-block: 12px;
}
.letters li + li {
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
.letter {
  display: flex;
  flex-direction: column;
  align-items: center;
  font-size: 0.75rem;
  line-height: 1.6;
  color: rgba(var(--v-theme-on-surface), 0.7);
}
.sign {
  font-size: 1.6rem;
  line-height: 1.4;
  color: rgb(var(--v-theme-on-surface));
}
.said {
  margin: 0;
  font-weight: 700;
  line-height: 1.7;
}
.small {
  margin: 2px 0 0;
  font-size: 0.8rem;
  line-height: 1.7;
  color: rgba(var(--v-theme-on-surface), 0.7);
}
.breath {
  grid-column: 2;
}
/* With room for it, the breath stands beside the drawing. */
@container (min-width: 440px) {
  .letters li {
    grid-template-columns: 64px 1fr 170px;
  }
  .breath {
    grid-column: 3;
  }
}
</style>
