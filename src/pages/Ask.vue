<template>
  <v-container class="ask-page pa-2">
    <v-card variant="outlined" class="h-100 d-flex flex-column">
      <AssistantPanel />
    </v-card>
  </v-container>
</template>

<script setup>
import { onMounted } from "vue"
import { useRoute, useRouter } from "vue-router"
import AssistantPanel from "@/components/Assistant/AssistantPanel.vue"
import { useAssistantStore } from "@/stores/assistantStore"
import { useAuthStore } from "@/stores/authStore"
import { useSessionStore } from "@/stores/sessionStore"

const route = useRoute()
const router = useRouter()
const assistant = useAssistantStore()
const sessions = useSessionStore()

// A question from Home is asked once and taken out of the address, so a reload
// does not ask it again. Outside a session it starts a new conversation.
onMounted(async () => {
  const question = String(route.query.q || "").trim()
  // Without a login it stays in the address, and is asked after the login.
  if (!question || !useAuthStore().isAuthenticated) return
  await router.replace({ query: {} })
  if (!sessions.loaded) await sessions.load()
  if (!sessions.active) assistant.load()
  assistant.ask(question)
})
</script>

<style scoped>
.ask-page {
  height: calc(100vh - 64px - var(--session-tabs, 0px));
  max-width: 860px;
}
</style>
