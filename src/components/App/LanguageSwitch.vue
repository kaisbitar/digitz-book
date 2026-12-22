<template>
  <v-btn
    variant="text"
    size="small"
    prepend-icon="mdi-translate"
    :lang="isEnglish ? 'ar' : 'en'"
    @click="setLocale(isEnglish ? 'ar' : 'en')"
  >
    {{ isEnglish ? "العربية" : "English" }}
  </v-btn>
</template>

<script setup>
import { isEnglish, setLocale } from "@/i18n"
</script>
