<!-- The letters of a root, read downwards as one sentence: each letter adds its part to the
     movement. Beside each, small, what it means in general. -->
<template>
  <div v-if="letters.length">
    <!-- `key`: another root builds its sentence anew. -->
    <ol :key="root" class="letters" :class="{ joined: isRoot }" dir="rtl" lang="ar">
      <li v-for="(item, i) in letters" :key="i" :style="{ '--at': i }">
        <span class="letter">{{ item.letter }}</span>
        <div>
          <div v-if="isRoot" class="clause">{{ clauseOf(item.key, item.place) }}{{ i < letters.length - 1 ? "،" : "." }}</div>
          <!-- Said once is enough for a letter that comes twice. -->
          <div v-if="!item.isAgain" :class="isRoot ? 'general' : 'clause'">
            <template v-if="isRoot">{{ item.name }}: {{ item.short }}</template>
            <template v-else>{{ item.meaning }}</template>
          </div>
        </div>
      </li>
    </ol>
    <p class="text-caption text-medium-emphasis mt-3 mb-0" :dir="isEnglish ? 'ltr' : 'rtl'">{{ t("قراءة في معاني الحروف، وليست حكمًا معجميًا.") }}</p>
  </div>
</template>

<script setup>
import { computed } from "vue"
import { isEnglish, t } from "@/i18n"
import { clauseOf } from "@/assets/letterClauses"
import { lettersByPlace } from "@/assets/letterMeanings"

const props = defineProps({
  // A root, or a word that has none: then the letters have no place in a root.
  root: { type: String, default: "" },
  isRoot: { type: Boolean, default: true },
})
const letters = computed(() => lettersByPlace(props.root))
</script>

<style scoped>
.letters {
  list-style: none;
}
.letters li {
  position: relative;
  display: flex;
  gap: 14px;
  padding-bottom: 18px;
}
.letters li:last-child {
  padding-bottom: 0;
}
.letter {
  flex: none;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  font-size: 1.35rem;
  line-height: 1;
  background: rgba(var(--v-theme-primary), 0.12);
}
.clause {
  padding-top: 7px;
  font-size: 1.05rem;
  line-height: 1.7;
}
.joined .clause {
  font-weight: 700;
}
.general {
  font-size: 0.8rem;
  line-height: 1.6;
  color: rgba(var(--v-theme-on-surface), 0.7);
}
/* From one letter to the next, and one after the other when they come. */
.joined li:not(:last-child)::before {
  content: "";
  position: absolute;
  top: 46px;
  bottom: 2px;
  inset-inline-start: 21px;
  width: 2px;
  background: rgb(var(--v-theme-primary));
  transform-origin: top;
  animation: on 0.5s calc(var(--at) * 0.6s + 0.4s) both;
}
.joined li > * {
  animation: come 0.5s calc(var(--at) * 0.6s) both;
}
@keyframes come {
  from {
    opacity: 0;
  }
}
@keyframes on {
  from {
    transform: scaleY(0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .joined li > *,
  .joined li::before {
    animation: none;
  }
}
</style>
