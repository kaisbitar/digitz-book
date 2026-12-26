<!-- Back to where the reader was, with the name of that place. It stands at the same
     spot on every page, so nobody has to look for it. -->
<template>
  <v-btn
    class="flex-shrink-0 back"
    :icon="!isWide"
    :size="isWide ? 'default' : 'small'"
    variant="text"
    :aria-label="label"
    :title="label"
    @click="goBack"
  >
    <v-icon :icon="isEnglish ? 'mdi-arrow-left' : 'mdi-arrow-right'" />
    <bdi v-if="isWide" class="ms-2 text-truncate name">{{ place }}</bdi>
  </v-btn>
</template>

<script setup>
import { computed } from "vue"
import { useDisplay } from "vuetify"
import { isEnglish, t } from "@/i18n"
import { useWayBack } from "@/hooks/useWayBack"

const { place, goBack } = useWayBack()
const { width } = useDisplay()
// The name of the place, where the search field leaves room for it.
const isWide = computed(() => width.value >= 1100)
const label = computed(() => t("العودة إلى: {place}", { place: place.value || t("المنزل") }))
</script>

<style scoped>
.name {
  max-width: 170px;
}
</style>
