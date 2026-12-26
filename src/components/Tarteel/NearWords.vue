<!-- The typed word does not stand in the Quran like that: say what is shown instead, and
     offer other words near it. Or it does, and another word has the same letters. -->
<template>
  <div v-if="near?.shown || near?.root || words.length || twins.length" class="d-flex align-center flex-wrap ga-2 mb-2 text-body-2 near">
    <span v-if="near?.shown">
      {{ t("لم نجد «{typed}» بهذه الكتابة. هذه نتائج أقرب كلمة: {shown}", near) }}
    </span>
    <span v-else-if="near?.root">
      {{ t("«{typed}» لا ترد بهذا اللفظ في القرآن. هذه كلمات الجذر {root}.", near) }}
    </span>
    <template v-if="twins.length">
      <span class="text-medium-emphasis">{{ t("بالحروف نفسها:") }}</span>
      <v-chip v-for="item in twins" :key="item.word" size="small" color="primary" variant="tonal" dir="rtl" @click="emit('pickTwin', item)">
        {{ item.word }} ({{ item.count }})
      </v-chip>
    </template>
    <template v-if="words.length">
      <span class="text-medium-emphasis">{{ t("هل تقصد:") }}</span>
      <div class="d-flex flex-wrap ga-1">
        <v-chip v-for="word in shown" :key="word" dir="rtl" lang="ar" size="small" color="primary" variant="tonal" @click="emit('pick', word)">
          {{ word }}
        </v-chip>
        <v-chip v-if="shown.length < words.length" size="small" variant="text" @click="isLong = true">
          {{ t("المزيد") }}
        </v-chip>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue"
import { useDisplay } from "vuetify"
import { t } from "@/i18n"

const props = defineProps({
  // { typed, shown, words }, or null when the word stands in the Quran.
  near: { type: Object, default: null },
  // [{ word, count }]: other words with exactly these letters.
  twins: { type: Array, default: () => [] },
})
const emit = defineEmits(["pick", "pickTwin"])

// On a phone the verses need the room.
const { xs } = useDisplay()
const few = computed(() => (xs.value ? 4 : 8))
const words = computed(() => props.near?.words || [])
const isLong = ref(false)
const shown = computed(() => (isLong.value ? words.value : words.value.slice(0, few.value)))
watch(
  () => props.near,
  () => (isLong.value = false),
)
</script>
