<template>
  <v-card-title class="d-flex align-center justify-space-between">
    <div class="d-flex align-center">
      {{
        analysisType === "exact"
          ? t('تحليل الثنائيات الحرفية المتساوية')
          : analysisType === "duality"
          ? t('تحليل الثنائيات الحرفية المتتابعة')
          : analysisType === "nineteen"
          ? t('تحليل القسمة على 19')
          : t('تحليل القسمة على الأعداد')
      }}
    </div>
    <div class="d-flex align-center">
      <v-btn-toggle
        :model-value="analysisType"
        @update:model-value="$emit('update:type', $event)"
        mandatory
        class="me-2"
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
defineProps({
  analysisType: {
    type: String,
    required: true,
  },
})

defineEmits(["update:type"])
</script>
