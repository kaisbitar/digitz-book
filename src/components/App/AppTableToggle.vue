<template>
  <v-btn
    icon
    size="small"
    variant="text"
    :aria-label="label"
    :title="label"
    @click="toggleView"
  >
    <v-icon>{{ viewIcon }}</v-icon>
  </v-btn>
</template>

<script setup>
import { useStore } from "@/stores/appStore"
import { computed } from "vue"
import { t } from "@/i18n"

const store = useStore()

const isMobileView = computed({
  get: () => store.getVersesMobileView,
  set: (value) => store.setVersesMobileView(value),
})

const viewIcon = computed(() =>
  isMobileView.value ? "mdi-format-list-bulleted" : "mdi-view-list"
)

const label = computed(() => (isMobileView.value ? t("عرض كجدول") : t("عرض كبطاقات")))

const toggleView = () => {
  isMobileView.value = !isMobileView.value
}
</script>

<style scoped></style>
