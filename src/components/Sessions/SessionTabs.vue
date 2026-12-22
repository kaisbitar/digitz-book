<!-- The tabs of the open session: one for each word, sura or conversation. -->
<template>
  <v-app-bar v-if="sessions.tabs.length" :height="HEIGHT" :elevation="0" class="border-b">
    <nav ref="strip" class="strip d-flex align-center h-100 px-2" :aria-label="t('تبويبات الجلسة')">
      <div
        v-for="tab in sessions.tabs"
        :key="tab.key"
        class="tab d-flex align-center flex-shrink-0"
        :class="{ current: tab.key === sessions.currentTab }"
        @mousedown.middle.prevent
        @auxclick="$event.button === 1 && close(tab.key)"
      >
        <button
          type="button"
          class="open d-flex align-center text-body-2"
          :aria-current="tab.key === sessions.currentTab ? 'page' : undefined"
          @click="show(tab.key)"
          @keydown.delete="close(tab.key)"
        >
          <v-icon size="16" class="me-1">{{ tabIcon(tab) }}</v-icon>
          <span class="text-truncate" dir="auto">{{ tabLabel(tab) }}</span>
        </button>
        <v-btn
          icon="mdi-close"
          size="24"
          variant="text"
          :aria-label="t('أغلق {name}', { name: tabLabel(tab) })"
          @click="close(tab.key)"
        >
          <v-icon size="14">mdi-close</v-icon>
        </v-btn>
      </div>
      <v-btn
        icon="mdi-plus"
        size="28"
        variant="text"
        class="flex-shrink-0 ms-1"
        :aria-label="t('تبويب جديد')"
        :title="t('تبويب جديد')"
        to="/"
      />
    </nav>
  </v-app-bar>
</template>

<script setup>
import { nextTick, onUnmounted, ref, watch } from "vue"
import { t } from "@/i18n"
import { tabIcon, tabLabel, useSessionTabs } from "@/sessions/useSessionTabs"
import { useSessionStore } from "@/stores/sessionStore"

const HEIGHT = 40

const sessions = useSessionStore()
const { show, close } = useSessionTabs()
const strip = ref(null)

// Pages that measure the screen themselves leave room for the strip.
const setRoom = (height) =>
  document.documentElement.style.setProperty("--session-tabs", `${height}px`)
watch(
  () => sessions.tabs.length > 0,
  (visible) => setRoom(visible ? HEIGHT : 0),
  { immediate: true },
)
onUnmounted(() => setRoom(0))

watch(
  () => sessions.currentTab,
  async () => {
    await nextTick()
    strip.value?.querySelector(".current")?.scrollIntoView({ block: "nearest", inline: "nearest" })
  },
  { immediate: true },
)
</script>

<style scoped>
.strip {
  gap: 4px;
  width: 100%;
  overflow-x: auto;
  scrollbar-width: thin;
}
.tab {
  max-width: 200px;
  height: 30px;
  padding-inline: 8px 2px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  border-radius: 6px;
}
.tab:hover {
  background: rgba(var(--v-theme-on-surface), 0.05);
}
.tab.current {
  border-color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.12);
}
.open {
  min-width: 0;
  height: 100%;
}
</style>
