<!-- Says that a session ended after a long pause, and offers to go on with it. -->
<template>
  <v-snackbar :model-value="!!sessions.endedId" :timeout="15000" :location="$vuetify.display.xs ? 'top' : 'bottom'" @update:model-value="sessions.endedId = null">
    {{
      auth.isAuthenticated
        ? t("انتهت جلستك السابقة بعد فترة من التوقف، وهي محفوظة.")
        : t("انتهت جلستك السابقة بعد فترة من التوقف.")
    }}
    <template #actions>
      <v-btn variant="tonal" @click="resume(sessions.endedId, { stay: true })">{{ t("تابعها") }}</v-btn>
      <v-btn icon="mdi-close" size="small" :aria-label="t('إغلاق')" @click="sessions.endedId = null" />
    </template>
  </v-snackbar>
</template>

<script setup>
import { t } from "@/i18n"
import { useSessionTabs } from "@/sessions/useSessionTabs"
import { useAuthStore } from "@/stores/authStore"
import { useSessionStore } from "@/stores/sessionStore"

const auth = useAuthStore()
const sessions = useSessionStore()
const { resume } = useSessionTabs()
</script>
