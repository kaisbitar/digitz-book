<template>
  <v-card-title class="d-flex align-center justify-space-between flex-wrap ga-2 text-wrap">
    <div>
      <h1 class="text-h6">{{ TYPES[analysisType].title }}</h1>
      <p class="text-body-2 text-medium-emphasis mb-0">{{ TYPES[analysisType].about }}</p>
    </div>
    <div class="d-flex align-center">
      <v-btn-toggle
        :model-value="analysisType"
        @update:model-value="$emit('update:type', $event)"
        mandatory
        density="comfortable"
        color="primary"
        variant="outlined"
        divided
      >
        <v-btn value="exact" size="small">{{ t('متساوية') }}</v-btn>
        <v-btn value="duality" size="small">{{ t('متتابعة') }}</v-btn>
        <v-btn value="nineteen" size="small">19</v-btn>
        <v-btn value="divisibility" size="small">{{ t('الأعداد') }}</v-btn>
      </v-btn-toggle>
    </div>
  </v-card-title>
</template>

<script setup>
import { t } from "@/i18n"
// What each analysis shows, and for which verses: two of them stop after fifty.
const TYPES = {
  exact: {
    title: t("تحليل الثنائيات الحرفية المتساوية"),
    about: t("آيات تنقسم جزأين عدد حروفهما متساوٍ. في القرآن كله."),
  },
  duality: {
    title: t("تحليل الثنائيات الحرفية المتتابعة"),
    about: t("مقطعان متتاليان، في كل منهما كلمتان أو أكثر، وعدد حروفهما متساوٍ. في أول خمسين آية فقط."),
  },
  nineteen: {
    title: t("تحليل القسمة على 19"),
    about: t("آيات عدد حروفها من مضاعفات 19. في القرآن كله."),
  },
  divisibility: {
    title: t("تحليل القسمة على الأعداد"),
    about: t("الأعداد التي تقسم عدد حروف الآية. في أول خمسين آية فقط."),
  },
}

defineProps({
  analysisType: {
    type: String,
    required: true,
  },
})

defineEmits(["update:type"])
</script>
