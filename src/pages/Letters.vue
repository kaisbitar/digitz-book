<!-- Every letter in its three places: drawn, said, and how the breath forms it. -->
<template>
  <div class="page-scroll">
    <v-container class="py-6" style="max-width: 1000px">
      <h1 class="text-h5 mb-2">{{ t("حركة الحروف") }}</h1>
      <p class="mb-1">{{ t("الخط المرسوم يصوّر الوصف المكتوب تحته، ويُقرأ من اليمين إلى اليسار.") }} {{ t("النقطة حيث تنتهي الحركة.") }}</p>
      <p class="text-body-2 text-medium-emphasis mb-6">
        {{ t("مسودة لم تُراجع: قراءة في معاني الحروف، وليست حكمًا معجميًا.") }}
        {{ t("مستلهمة من عالم سبيط النيلي وغيث البطيخي، والرسم رسمنا.") }}
      </p>

      <div role="table" :aria-label="t('حركة الحروف')" class="table" dir="rtl" lang="ar">
        <div role="row" class="row head">
          <span v-for="name in HEAD" :key="name" role="columnheader">{{ name }}</span>
        </div>
        <div v-for="{ letter, name } in letters" :key="letter" role="row" class="row">
          <div role="rowheader" class="letter">
            <span class="sign">{{ letter }}</span> <span class="small">{{ name }}</span>
          </div>
          <div v-for="place in [0, 1, 2]" :key="place" role="cell" class="place">
            <LetterDrawing :letter="letter[0]" :place="place" />
            <p>{{ LETTER_POSITIONS[letter[0]][place] }}</p>
          </div>
          <p role="cell" class="breath small">
            <strong>{{ LETTER_SOUNDS[letter[0]].where }}</strong><br />
            {{ LETTER_SOUNDS[letter[0]].air }}
          </p>
        </div>
      </div>
    </v-container>
  </div>
</template>

<script setup>
import { t } from "@/i18n"
import { letters } from "@/assets/letterMeanings"
import { LETTER_POSITIONS } from "@/assets/letterPositions"
import { LETTER_SOUNDS } from "@/assets/letterSounds"
import LetterDrawing from "@/components/Tarteel/LetterDrawing.vue"

const HEAD = ["الحرف", "أول الجذر", "وسطه", "آخره", "المخرج والنَّفَس"]
</script>

<style scoped>
.row {
  display: grid;
  grid-template-columns: 64px repeat(3, 1fr) 180px;
  gap: 8px 16px;
  padding-block: 12px;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  text-align: center;
}
.head {
  font-weight: 700;
  border-top: 0;
}
.sign {
  display: block;
  font-size: 1.75rem;
  line-height: 1.4;
}
.place {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.place p {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.6;
}
.small {
  font-size: 0.8rem;
  line-height: 1.7;
  color: rgba(var(--v-theme-on-surface), 0.7);
}
.breath {
  margin: 0;
  text-align: start;
}
@media (max-width: 800px) {
  .row {
    grid-template-columns: repeat(3, 1fr);
    gap: 4px 10px;
  }
  /* The letter and the breath each have a line of their own. */
  .letter,
  .breath {
    grid-column: 1 / -1;
    text-align: start;
  }
  .letter .sign {
    display: inline;
  }
  .place p {
    font-size: 0.8rem;
  }
  .head span:first-child,
  .head span:last-child {
    /* Out of sight, and still the name of its column. */
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .head {
    position: sticky;
    top: 0;
    z-index: 1;
    background: rgb(var(--v-theme-background));
  }
}
</style>
