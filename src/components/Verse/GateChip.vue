<!-- From a verse to its gate: the other verses with the same two names. -->
<template>
  <v-chip
    size="small"
    variant="tonal"
    color="primary"
    prepend-icon="mdi-door-open"
    :to="{ name: 'bawabat', query: { gate: gate.key } }"
  >
    {{ t("بوابة {names} ({n})", { names: gate.label, n: gate.refs.length }) }}
  </v-chip>
</template>

<script setup>
import { t } from "@/i18n"

defineProps({ gate: { type: Object, required: true } })
</script>
