<template>
  <v-app>
    <router-view />
    <SessionEnded />
    <v-snackbar :model-value="dataStore.loadFailed || dataStore.pageFailed" :timeout="-1" location="top" color="error">
      {{ dataStore.pageFailed ? t("تعذّر تحميل الصفحة. تحقّق من اتصالك.") : t("تعذّر تحميل النص. تحقّق من اتصالك.") }}
      <template #actions>
        <v-btn variant="text" @click="tryAgain">{{ t("أعد المحاولة") }}</v-btn>
      </template>
    </v-snackbar>
  </v-app>
</template>

<script setup>
import { t } from "@/i18n"
import { useStore } from "@/stores/appStore"
import { useDataStore } from "@/stores/dataStore"
import { useDisplay, useTheme } from "vuetify"
import SessionEnded from "@/components/Sessions/SessionEnded.vue"
import { usePageTitle } from "@/hooks/usePageTitle"
import { useSessionRecorder } from "@/sessions/useSessionRecorder"
const display = useDisplay()
const theme = useTheme()

const store = useStore()
const dataStore = useDataStore()
useSessionRecorder()
usePageTitle()

// The saved theme applies from the first paint, on every page. The theme menu
// only changes the setting.
watch(
  () => store.getCurrentTheme,
  (name) => (theme.global.name.value = name in theme.themes.value ? name : "light"),
  { immediate: true },
)

const getTheData = async () => {
  await dataStore.getQuranData()
}

// A page that is missing needs the whole app again.
const tryAgain = () => (dataStore.pageFailed ? location.reload() : getTheData())

const isMobile = computed(() => {
  return display.xs.value
})

onMounted(async () => {
  if (isMobile.value) {
    store.setVersesMobileView(true)
  }
  await getTheData()
})
</script>

<style lang="scss">
@import "@/styles/variables.scss";
$body-font-family: "Almarai", sans-serif;

html {
  font-family: $body-font-family !important;
  font-size: clamp(16px, 12px + 0.5vw, 18px);
  overflow: hidden;
  position: relative;
}

/* The window never scrolls, so a page scrolls inside itself. dvh, not vh: on a
   phone 100vh reaches behind the browser toolbar. */
.page-scroll {
  height: calc(100vh - var(--v-layout-top, 0px));
  height: calc(100dvh - var(--v-layout-top, 0px));
  overflow-x: hidden;
  overflow-y: auto;
}

.sura-chart-overflow {
  height: calc(100vh - 100px);
  overflow: auto;
}

.v-application,
.v-overlay-container,
.v-tab,
.text-caption,
.text-h2,
.text-h4,
.text-h6,
.text-h5,
.text-h3,
.text-h1,
.text-sm-h4,
.text-sm-h5,
.text-sm-h3,
.text-h4,
.text-subtitle-1,
.text-subtitle-2,
.text-body-1,
.text-body-2,
.text-overline {
  font-family: $body-font-family !important;
}

input::placeholder {
  text-overflow: ellipsis;
}

/* Room for the dots under ي: the fields and names cut off what hangs lower. */
.v-field__input,
.text-truncate {
  line-height: 1.75 !important;
}

/* English buttons in normal letters, as in the rest of the app. */
.v-btn {
  text-transform: none !important;
}

/* Where the keyboard is: a frame, as on the fields. */
.v-btn:focus-visible,
.v-chip:focus-visible,
.v-tab:focus-visible,
.v-list-item:focus-visible,
.v-data-table__th:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: -2px;
}

/* A finger needs more room than a mouse. */
@media (hover: none) {
  .v-btn--size-small:not(.v-btn--icon) {
    --v-btn-height: 34px;
  }
  .v-btn--icon.v-btn--size-x-small {
    width: 34px;
    height: 34px;
  }
}

/* Calm movement for those who ask their system for it. */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}

/* What cannot be pressed yet is the dimmest button, not the brightest. */
.v-btn--disabled.v-btn--variant-elevated,
.v-btn--disabled.v-btn--variant-flat {
  background: rgba(var(--v-theme-on-surface), 0.12) !important;
  color: rgba(var(--v-theme-on-surface), 0.5) !important;
}
.v-btn--disabled.v-btn--variant-elevated > .v-btn__overlay,
.v-btn--disabled.v-btn--variant-flat > .v-btn__overlay {
  opacity: 0 !important;
}

/* On black a shadow cannot be seen: what lies over the page has an edge. */
.v-theme--dark .v-overlay__content > .v-card,
.v-theme--dark .v-overlay__content > .v-list,
.v-overlay__content > .v-card.v-theme--dark,
.v-overlay__content > .v-list.v-theme--dark {
  border: thin solid rgba(var(--v-theme-on-surface), 0.22) !important;
}

/* The charts bring one dark grey for both themes. */
.apexcharts-xaxis-label,
.apexcharts-xaxis-title-text {
  fill: rgba(var(--v-theme-on-surface), 0.75) !important;
}

.v-table--density-default {
  --v-table-header-height: 56px !important;
  --v-table-row-height: 31px !important;
}

.tableItem {
  cursor: pointer;
}

.tableStyle td {
  border: none !important;
}

.highlight-match {
  color: rgb(var(--v-theme-on-match));
  background: rgb(var(--v-theme-match)) !important;
}

.active-verse-text .highlight-match,
.active-verse-table .highlight-match,
.active-word-card-item .highlight-match,
.selected-verse .highlight-match {
  color: rgb(var(--v-theme-on-highlight));
  background: rgb(var(--v-theme-highlight)) !important;
}

.count-key-item,
.verse-card-item-title {
  letter-spacing: 0 !important;
  color: rgb(var(--v-theme-count-key-item));
}

.v-card-text.verse-card-item-text {
  font-size: 1.125rem;
  max-width: 1083px;
  opacity: 0.9;
}

.text-caption {
  font-size: 0.875rem !important;
}

.v-card-subtitle {
  font-size: 1rem !important;
}

.activeSuraItem,
.active-verse-table,
.active-verse-text,
.active-index-item,
.active-tarteel-item,
.active-word-card-item {
  background: rgb(var(--v-theme-active-row), 100%) !important;
}

.v-card {
  border-color: rgba(var(--v-theme-on-surface), 0.1) !important;
}

.dialog-header {
  display: flex;
  margin-top: -36px;
  position: relative;
  justify-content: flex-end;
  margin-inline-end: 56px;
  align-items: center;
}
.v-application,
.v-tab,
.v-btn,
.v-card-subtitle,
.v-card-text,
.text-caption,
.text-sm-h3,
.text-h4,
.font-weight-bold,
.text-h4 .font-weight-bold,
.v-card-text,
.highlight-match {
  letter-spacing: 0 !important;
}

@media (min-width: 960px) {
  .main-column.v-container {
    max-width: 75vw;
  }
}
</style>
