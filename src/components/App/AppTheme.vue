<template>
  <v-radio-group
    :model-value="appStore.getCurrentTheme"
    :aria-label="t('المظهر')"
    color="primary"
    hide-details
    @update:model-value="appStore.updatePreferences({ theme: $event })"
  >
    <v-radio v-for="option in options" :key="option.value" :value="option.value" color="primary">
      <template #label>
        <!-- The colours themselves say more than a name. -->
        <span class="swatch me-3" :style="{ background: option.background, color: option.primary }" aria-hidden="true">●</span>
        {{ option.label }}
      </template>
    </v-radio>
  </v-radio-group>
</template>

<script setup>
import { useTheme } from "vuetify"
import { t } from "@/i18n"
import { useStore } from "@/stores/appStore"

const appStore = useStore()
const { themes } = useTheme()

const options = [
  { value: "light", label: t("نهار") },
  { value: "testing2", label: t("نهار زاهٍ") },
  { value: "dark", label: t("ليل") },
  { value: "testing", label: t("ليل هادئ") },
].map((option) => {
  const { background, primary } = themes.value[option.value].colors
  return { ...option, background, primary }
})
</script>

<style scoped>
.swatch {
  display: inline-grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.3);
  border-radius: 50%;
  font-size: 0.8rem;
  line-height: 1;
}
</style>
