<!-- In place of a feature that needs a login. Leads back here afterwards. -->
<template>
  <v-alert type="info" variant="tonal" icon="mdi-lock-outline" class="flex-grow-0 flex-shrink-0">
    <div><slot /></div>
    <!-- There is no sign-up yet: say so before someone looks for it. -->
    <div class="text-caption">{{ t("الحسابات لفريق رُسُل وحده الآن.") }}</div>
    <v-btn
      class="mt-2"
      size="small"
      color="primary"
      :to="{ name: 'Login', query: { redirect: route.fullPath } }"
    >
      {{ t("تسجيل الدخول") }}
    </v-btn>
  </v-alert>
</template>

<script setup>
import { useRoute } from "vue-router"
import { t } from "@/i18n"

const route = useRoute()
</script>
