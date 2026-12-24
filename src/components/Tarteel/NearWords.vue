<!-- The typed word does not stand in the Quran like that: say what is shown
     instead, and offer other words near it. -->
<template>
  <div v-if="near.shown || near.words.length" class="near d-flex align-center flex-wrap ga-2 mb-2 text-body-2">
    <span v-if="near.shown">
      {{ t("لم نجد «{typed}» بهذه الكتابة. هذه نتائج أقرب كلمة: {shown}", near) }}
    </span>
    <template v-if="near.words.length">
      <span class="text-medium-emphasis">{{ t("هل تقصد:") }}</span>
      <div class="d-flex flex-wrap ga-1" dir="rtl">
        <v-chip
          v-for="word in shown"
          :key="word"
          size="small"
          color="primary"
          variant="tonal"
          @click="emit('pick', word)"
        >
          {{ word }}
        </v-chip>
        <v-chip v-if="shown.length < near.words.length" size="small" variant="text" @click="isLong = true">
          {{ t("المزيد") }}
        </v-chip>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue"
import { t } from "@/i18n"

const props = defineProps({ near: { type: Object, required: true } })

const FEW = 8
const isLong = ref(false)
const shown = computed(() => (isLong.value ? props.near.words : props.near.words.slice(0, FEW)))
watch(
  () => props.near,
  () => (isLong.value = false),
)
const emit = defineEmits(["pick"])
</script>
