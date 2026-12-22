<template>
  <v-radio-group
    :model-value="appStore.getCurrentTheme"
    @update:model-value="appStore.updatePreferences({ theme: $event })"
    mandatory
    color="primary"
  >
    <v-radio
      v-for="option in themeOptions"
      :key="option.value"
      :value="option.value"
      color="primary"
    >
      <template v-slot:label>
        <span class="d-flex align-center">
          <v-icon
            end
            class="me-4"
            :color="option.color"
            :class="{ 'text-h5': appStore.getCurrentTheme === option.value }"
          >
            {{ option.icon }}
          </v-icon>
          {{ option.label }}
        </span>
      </template>
    </v-radio>
  </v-radio-group>
</template>

<script setup>
import { t } from "@/i18n"
import { useStore } from "@/stores/appStore"

const appStore = useStore()

const themeOptions = [
  {
    value: "light",
    label: t("نهار"),
    icon: "mdi-white-balance-sunny",
    color: "yellow",
  },
  {
    value: "dark",
    label: t("ليل"),
    icon: "mdi-moon-waning-crescent",
    color: "grey-darken",
  },
  {
    value: "testing",
    label: t("لون ليلي"),
    icon: "mdi-palette",
    color: "grey-darken",
  },
  {
    value: "testing2",
    label: t("لون نهاري"),
    icon: "mdi-palette",
    color: "grey-darken",
  },
]
</script>
