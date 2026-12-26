<!-- The assistant, laid out like the results: the earlier conversations on the start side,
     the text in the middle once an answer leads to it, the conversation beside it. -->
<template>
  <div class="ask-page pa-2" :class="{ reading: at, listed: hasList }">
    <aside v-if="hasList" class="pane"><AssistantHistory /></aside>
    <VerseReader v-if="at && hasRoom" :at="at" @close="closeReader" />
    <section class="pane chat"><AssistantPanel :has-history="!hasList" /></section>

    <!-- On a phone the text lies over the conversation. No window of its own: the Back of the
         phone is simply one step in the history. -->
    <div v-if="at && !hasRoom" class="over"><VerseReader :at="at" @close="closeReader" /></div>
  </div>
</template>

<script setup>
import { computed, onMounted, provide, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useDisplay } from "vuetify"
import { t } from "@/i18n"
import AssistantHistory from "@/components/Assistant/AssistantHistory.vue"
import AssistantPanel from "@/components/Assistant/AssistantPanel.vue"
import VerseReader from "@/components/Verse/VerseReader.vue"
import { useAssistantStore } from "@/stores/assistantStore"
import { useAuthStore } from "@/stores/authStore"
import { useSessionStore } from "@/stores/sessionStore"
import { readAt } from "@/utils/verseAt"

const route = useRoute()
const router = useRouter()
const assistant = useAssistantStore()
const auth = useAuthStore()
const sessions = useSessionStore()
const { width } = useDisplay()
const hasList = computed(() => width.value >= 1100 && auth.isAuthenticated)
const hasRoom = computed(() => width.value >= 760)

provide("opensBeside", true)
const at = computed(() => readAt(route.query.at))
const withoutReader = () => ({ query: { ...route.query, at: undefined } })
const closeReader = () => {
  if (!at.value) return
  // Back to the entry before, if that is the page without the text; else in its place.
  const back = window.history.state?.back
  if (back && router.resolve(back).fullPath === router.resolve(withoutReader()).fullPath) router.back()
  else router.replace(withoutReader())
}

// A question from Home is asked once and taken out of the address, so a reload does not
// ask it again. It starts a new conversation; the last one stands in the list. One from
// the search field, while the page is open, goes on with the conversation on it.
const askFromAddress = async (isNew = false) => {
  if (route.name !== "ask") return
  const question = String(route.query.q || "").trim()
  // Without a login it stays in the address, and is asked after the login.
  if (!question || !auth.isAuthenticated) return
  // Back leads here from the page of the login: the question was asked then.
  const wasAsked = !!window.history.state?.forward && assistant.messages.some(({ role, content }) => role === "user" && content === question)
  await router.replace({ query: {} })
  if (wasAsked) return
  if (!sessions.loaded) await sessions.load()
  if (isNew && !assistant.loading) await sessions.newConversation()
  assistant.ask(question)
}
watch(() => route.query.q, () => askFromAddress())
onMounted(() => askFromAddress(true))
</script>

<style scoped>
.ask-page {
  display: grid;
  grid-template-columns: minmax(0, 860px);
  justify-content: center;
  gap: 8px;
  height: calc(100dvh - var(--v-layout-top));
}
.pane {
  min-height: 0;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  border-radius: 6px;
}
.over {
  position: fixed;
  inset: 0;
  z-index: 1900; /* over the header, under menus and windows */
  background: rgb(var(--v-theme-surface));
}
@media (min-width: 760px) {
  .reading {
    grid-template-columns: minmax(0, 1fr) minmax(300px, 420px);
    justify-content: stretch;
  }
}
.ask-page.listed {
  grid-template-columns: 250px minmax(0, 860px);
}
.ask-page.listed.reading {
  grid-template-columns: 250px minmax(0, 1fr) minmax(320px, 420px);
}
</style>
