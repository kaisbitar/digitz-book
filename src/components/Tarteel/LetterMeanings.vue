<!-- The letters of a root. First together: their drawings joined to one line, and one sentence.
     Then one by one: what each does in this place, drawn and said, and how the breath forms it. -->
<template>
  <div v-if="letters.length" class="letter-meanings">
    <section v-if="isTogether" class="whole" dir="rtl" lang="ar">
      <h4>{{ title }}</h4>
      <!-- A long root (إستبرق) scrolls, rather than being drawn too small to see. -->
      <div
        ref="room"
        :key="root"
        class="room"
        :class="{ goesOn }"
        :tabindex="isLong ? 0 : undefined"
        :role="isLong ? 'group' : undefined"
        :aria-label="isLong ? title : undefined"
        @scroll="look"
      >
        <LetterDrawing :steps="letters" :style="{ minWidth: isLong ? `${letters.length * 56}px` : undefined }" />
      </div>
      <p class="sentence">{{ sentence }}</p>
    </section>
    <h4 v-if="isTogether" class="mt-4" dir="rtl" lang="ar">كل حرف في موضعه</h4>
    <ol class="letters" dir="rtl" lang="ar">
      <li v-for="(item, i) in letters" :key="i">
        <div class="letter">
          <span class="sign">{{ item.letter }}</span>
          <span>{{ item.name }}</span>
          <span v-if="hasPlaces">{{ places[item.place] }}</span>
        </div>
        <div class="here">
          <LetterDrawing v-if="hasPlaces" :letter="item.key" :place="item.place" />
          <p class="said">{{ hasPlaces ? item.text : item.meaning }}</p>
          <!-- Said once is enough for a letter that comes twice. -->
          <p v-if="hasPlaces && !item.isAgain" class="small">معنى الحرف عامّةً: {{ item.short }}</p>
        </div>
        <p v-if="!item.isAgain" class="breath small">
          <strong>المخرج:</strong> {{ LETTER_SOUNDS[item.key].where }}<br />
          <strong>النَّفَس:</strong> {{ LETTER_SOUNDS[item.key].air }}
        </p>
      </li>
    </ol>
    <p class="text-caption text-medium-emphasis mt-3 mb-0" :dir="isEnglish ? 'ltr' : 'rtl'">
      <template v-if="hasPlaces">{{ t("الخط المرسوم يصوّر الوصف المكتوب تحته، ويُقرأ من اليمين إلى اليسار.") }}</template>
      {{ t("مسودة لم تُراجع: قراءة في معاني الحروف، وليست حكمًا معجميًا.") }}
      <router-link to="/letters">{{ t("كل الحروف في مواضعها") }}</router-link>
    </p>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue"
import { isEnglish, t } from "@/i18n"
import { lettersByPlace } from "@/assets/letterMeanings"
import { clauseOf } from "@/assets/letterClauses"
import { LETTER_SOUNDS } from "@/assets/letterSounds"
import { rootOf } from "@/utils/roots"
import LetterDrawing from "@/components/Tarteel/LetterDrawing.vue"

const props = defineProps({
  // A root, or a word that has none (كهيعص، موسى، من): then its letters have their place in the word.
  root: { type: String, default: "" },
  isRoot: { type: Boolean, default: true },
})
const places = computed(() => (props.isRoot ? ["أول الجذر", "وسطه", "آخره"] : ["أول الكلمة", "وسطها", "آخرها"]))
const letters = computed(() => lettersByPlace(props.root))
// The owners have not decided on a reading of الله: only the letters stand there.
const hasPlaces = computed(() => props.isRoot || rootOf(props.root) !== "الله")
// ص، ق، ن stand alone: then the three places of the one letter.
const isTogether = computed(() => hasPlaces.value && !letters.value[0]?.isAlone)
const sentence = computed(() => `${letters.value.map(({ key, place }) => clauseOf(key, place)).join("، ")}.`)
const title = computed(() => (props.isRoot ? `حروف الجذر «${props.root}» معًا` : `حروف «${props.root}» معًا`))

// A shade at the edge says that a long root goes on.
const isLong = computed(() => letters.value.length > 3)
const room = ref(null)
const goesOn = ref(false)
const look = () => {
  const { scrollLeft = 0, clientWidth = 0, scrollWidth = 0 } = room.value || {}
  goesOn.value = Math.abs(scrollLeft) + clientWidth < scrollWidth - 2
}
const sizes = new ResizeObserver(look)
onMounted(() => room.value && sizes.observe(room.value))
watch(room, (now) => {
  sizes.disconnect()
  if (now) sizes.observe(now)
})
onUnmounted(() => sizes.disconnect())
</script>

<style scoped>
.letter-meanings {
  container-type: inline-size;
}
.whole {
  padding: 12px;
  border-radius: 8px;
  background: rgba(var(--v-theme-primary), 0.07);
}
h4 {
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), 0.7);
}
.room {
  overflow-x: auto;
}
.goesOn {
  background: linear-gradient(to right, rgba(var(--v-theme-on-surface), 0.22), transparent) left / 20px 100% no-repeat;
}
.room > * {
  margin-inline: auto;
}
.sentence {
  margin: 6px 0 0;
  font-size: 1.1rem;
  font-weight: 700;
  line-height: 1.8;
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
