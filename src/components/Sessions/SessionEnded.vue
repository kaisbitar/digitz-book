<!-- Says that a session ended after a long pause, and offers to go on with it. -->
<template>
  <v-snackbar :model-value="!!sessions.endedId" :timeout="15000" @update:model-value="sessions.endedId = null">
    {{ t("انتهت جلستك السابقة بعد فترة من التوقف، وهي محفوظة.") }}
    <template #actions>
      <v-btn color="primary" variant="tonal" @click="resume(sessions.endedId)">{{ t("تابعها") }}</v-btn>
      <v-btn icon="mdi-close" size="small" :aria-label="t('إغلاق')" @click="sessions.endedId = null" />
    </template>
  </v-snackbar>
</template>

<script setup>
import { t } from "@/i18n"
import { useSessionTabs } from "@/sessions/useSessionTabs"
import { useSessionStore } from "@/stores/sessionStore"

const sessions = useSessionStore()
const { resume } = useSessionTabs()
</script>
