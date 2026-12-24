<!-- The numbers of a verse or a word (letters, words, place, value) are there for
     whoever wants to count, and out of the way for whoever reads. -->
<template>
  <v-btn
    icon="mdi-numeric"
    size="small"
    :variant="store.getShowNumbers ? 'tonal' : 'text'"
    :color="store.getShowNumbers ? 'primary' : undefined"
    :aria-label="t('الأرقام')"
    :title="t('الأرقام')"
    :aria-pressed="store.getShowNumbers"
    @click="store.updatePreferences({ showNumbers: !store.getShowNumbers })"
  />
</template>

<script setup>
import { t } from "@/i18n"
import { useStore } from "@/stores/appStore"

const store = useStore()
</script>
