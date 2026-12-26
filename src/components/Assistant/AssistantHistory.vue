<!-- The earlier conversations with the assistant, the newest first, and a new one. -->
<template>
  <nav class="history d-flex flex-column" :aria-label="t('المحادثات')">
    <div class="pa-2">
      <v-btn block variant="tonal" color="primary" prepend-icon="mdi-plus" @click="begin">{{ t("محادثة جديدة") }}</v-btn>
    </div>
    <v-list v-if="sessions.enabled && sessions.conversations.length" class="flex-grow-1 overflow-y-auto py-0" density="compact" nav>
      <v-list-item
        v-for="item in sessions.conversations"
        :key="item.id"
        :active="item.isOpen"
        :aria-current="item.isOpen ? 'true' : undefined"
        color="primary"
        @click="open(item)"
      >
        <v-list-item-title class="title" dir="auto">{{ item.title }}</v-list-item-title>
        <v-list-item-subtitle>{{ when(item.at) }}</v-list-item-subtitle>
        <template #append>
          <!-- Two taps: the bin stands beside what opens the conversation. -->
          <v-btn v-if="asked === item.id" size="x-small" variant="flat" color="error" @click.stop="sessions.removeConversation(item.id)">{{ t("احذفها؟") }}</v-btn>
          <v-btn v-else icon="mdi-delete-outline" size="x-small" variant="text" class="remove" :aria-label="t('احذف المحادثة: {title}', { title: item.title })" @click.stop="askFirst(item.id)" />
        </template>
      </v-list-item>
    </v-list>
    <p v-else class="px-4 py-2 text-body-2 text-medium-emphasis">
      {{ sessions.enabled ? t("تُحفظ محادثاتك هنا، في هذا المتصفح وحده.") : t("الحفظ مُوقَف في صفحة الجلسات، فلا تُحفظ المحادثات.") }}
    </p>
  </nav>
</template>

<script setup>
import { onUnmounted, ref } from "vue"
import { locale, t } from "@/i18n"
import { useSessionStore } from "@/stores/sessionStore"

const emit = defineEmits(["chosen"])
const sessions = useSessionStore()

const asked = ref(null)
let timer
const askFirst = (id) => {
  asked.value = id
  clearTimeout(timer)
  timer = setTimeout(() => (asked.value = null), 4000)
}
onUnmounted(() => clearTimeout(timer))

const begin = async () => {
  await sessions.newConversation()
  emit("chosen")
}
const open = async ({ id }) => {
  await sessions.openConversation(id)
  emit("chosen")
}
const when = (at) => {
  const date = new Date(at)
  const language = locale === "en" ? "en-GB" : "ar"
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString(language, { hour: "numeric", minute: "2-digit" })
    : date.toLocaleDateString(language, { day: "numeric", month: "long" })
}
</script>

<style scoped>
.history {
  min-height: 0;
  height: 100%;
}
.title {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  white-space: normal;
}
.remove {
  opacity: 0.55;
}
.remove:hover,
.remove:focus-visible {
  opacity: 1;
}
</style>
