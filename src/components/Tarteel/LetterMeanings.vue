<!-- The letters of a root, each with its meaning and what its place in the root adds. -->
<template>
  <div v-if="letters.length">
    <ol class="letters">
      <li v-for="item in letters" :key="item.from" class="py-3">
        <div class="d-flex align-baseline ga-3">
          <span class="text-h6">{{ item.letter }}</span>
          <span class="text-medium-emphasis">{{ item.name }}</span>
          <span v-if="isRoot" class="text-caption text-medium-emphasis">{{ PLACES[item.place] }}</span>
        </div>
        <div>{{ item.meaning }}</div>
        <div v-if="isRoot" class="text-body-2 mt-1">
          <b>{{ t("في هذا الموضع") }}:</b> {{ item.text }}<template v-if="item.to > item.from">، وتكراره يؤكّد المعنى</template>.
        </div>
      </li>
    </ol>
    <p class="text-caption text-medium-emphasis mt-2 mb-0">{{ t("قراءة في معاني الحروف، وليست حكمًا معجميًا.") }}</p>
  </div>
</template>

<script setup>
import { computed } from "vue"
import { t } from "@/i18n"
import { lettersByPlace } from "@/assets/letterMeanings"

const props = defineProps({
  // A root, or a word that has none: then the letters have no place in a root.
  root: { type: String, default: "" },
  isRoot: { type: Boolean, default: true },
})

const PLACES = [t("أول الجذر"), t("وسطه"), t("آخره")]
const letters = computed(() => lettersByPlace(props.root))
</script>

<style scoped>
.letters {
  padding: 0;
  list-style: none;
}
.letters > li + li {
  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.1);
}
</style>
