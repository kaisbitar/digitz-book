<template>
  <v-container class="ask-page pa-2">
    <v-card variant="outlined" class="h-100 d-flex flex-column">
      <AssistantPanel />
    </v-card>
  </v-container>
</template>

<script setup>
import { onMounted, watch } from "vue"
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
// Also when the page is open already, and the question comes from the search field.
const askFromAddress = async () => {
  if (route.name !== "ask") return
  const question = String(route.query.q || "").trim()
  // Without a login it stays in the address, and is asked after the login.
  if (!question || !useAuthStore().isAuthenticated) return
  await router.replace({ query: {} })
  if (!sessions.loaded) await sessions.load()
  if (!sessions.active && !assistant.loading) assistant.startAnew()
  assistant.ask(question)
}
watch(() => route.query.q, askFromAddress)
onMounted(askFromAddress)
</script>

<style scoped>
.ask-page {
  height: calc(100dvh - var(--v-layout-top));
  max-width: 860px;
}
</style>
