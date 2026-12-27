<template>
  <v-app-bar :elevation="0" density="comfortable" location="top">
    <v-app-bar-nav-icon
      :aria-label="t('القائمة')"
      :aria-expanded="isMobile ? drawer : isPinned"
      @click="toggleMenu"
      :class="isPhone ? undefined : 'me-2'"
    />
    <AppBack v-if="!isHome || before.name !== 'home'" />
    <v-app-bar-title
      class="me-6 brand-title"
      style="max-width: 140px; cursor: pointer"
      v-if="!isMobile && !isHome"
      @click="handleNavigation('/')"
    >
      {{ t('رُسُلْ') }}
    </v-app-bar-title>
    <v-container
      v-if="!isHome"
      class="py-0 flex-grow-1"
      :class="{ 'px-1': isPhone }"
      style="max-width: 480px"
      fluid
    >
      <SearchBar :autoFocus="false" />
    </v-container>

    <v-spacer v-if="!isPhone || isHome" />
    <!-- For someone who opens the app for the first time and does not read Arabic. -->
    <LanguageSwitch v-if="isHome" />
    <!-- On a phone the search needs the room; the tabs below show the session. -->
    <v-btn
      v-if="sessions.active && !isPhone && !isHome"
      size="small"
      variant="tonal"
      color="primary"
      :icon="isMobile"
      :aria-label="`${t('الجلسات')}: ${sessionTitle(sessions.active)}`"
      to="/sessions"
    >
      <v-icon :class="{ 'me-1': !isMobile }">mdi-record-circle-outline</v-icon>
      <span v-if="!isMobile" class="session-title text-truncate">{{ t("جلسة: {title}", { title: sessionTitle(sessions.active, 1) }) }}</span>
    </v-btn>
    <AppToggleBtn
      v-if="!isHome"
      id="suras-toggle"
      class="mx-0 mx-sm-4"
      :btnText="t('السور')"
      :btnVariant="indexDrawerState ? 'tonal' : 'text'"
      :isActive="indexDrawerState"
      inActiveIcon="mdi-book-open-outline"
      activeIcon="mdi-book-open"
      size="default"
      :aria-expanded="indexDrawerState"
      @toggle="toggleIndexDrawer"
    />
    <!-- On a phone it stands in the menu: the search needs the room. -->
    <AccountMenu v-if="!isPhone || isHome" />
  </v-app-bar>

  <!-- Home has its own search, and stays as calm as it is: only the menu comes with it. -->
  <template v-if="!isHome">
    <SessionTabs />
    <TableQuranIndex />
  </template>

  <AppNavDrawer
    v-model="drawer"
    :rail="!isMobile && !isPinned"
    :permanent="!isMobile"
    location="start"
    :temporary="isMobile"
    :navigationItems="navigationItems"
    :activeRoute="activeRoute"
    :expand-on-hover="!isMobile && !isPinned && canHover"
    :withAccount="isPhone"
    :inert="isMobile && !drawer"
    @navigateTo="handleNavigation"
    @widen="pin(true)"
    @tazkiya="openTazkiya"
  />
</template>

<script setup>
import { t } from "@/i18n"
import { ref, computed, watch } from "vue"
import { useRouter } from "vue-router"
import { useDisplay } from "vuetify"
import { useBackCloses, useWayBack } from "@/hooks/useWayBack"
import { isTazkiyaOpen } from "@/hooks/useTazkiya"
import { useStore } from "@/stores/appStore"
import { useSessionStore } from "@/stores/sessionStore"
import { sessionTitle } from "@/stores/sessionStore"
import SearchBar from "@/components/SearchBar.vue"
import SessionTabs from "@/components/Sessions/SessionTabs.vue"
import AccountMenu from "@/components/Auth/AccountMenu.vue"
import AppBack from "@/components/App/AppBack.vue"
import LanguageSwitch from "@/components/App/LanguageSwitch.vue"

const router = useRouter()
const display = useDisplay()
const activeRoute = computed(() => router.currentRoute.value.name)
const isHome = computed(() => activeRoute.value === "home")
const { before } = useWayBack()

const drawer = ref(false)

const store = useStore()
const sessions = useSessionStore()

// On a wide screen the menu is a slim bar of icons. Hovering shows the names; the three
// lines keep them open. A touch screen has no hovering: there it closes after a choice.
const canHover = window.matchMedia("(hover: hover)").matches
const isPinned = computed(() => !!store.userPreferences.menuOpen)
const pin = (menuOpen) => store.updatePreferences({ menuOpen })
const toggleMenu = () => (isMobile.value ? (drawer.value = !drawer.value) : pin(!isPinned.value))

const handleNavigation = (route) => {
  // Already in the text: the same page again would only be a step that Back has to undo.
  const { name, query } = router.currentRoute.value
  if (route !== "/sura" || name !== "sura" || query.detail) router.push(route)
  if (isMobile.value) drawer.value = false
  else if (!canHover) pin(false)
}

const openTazkiya = () => {
  drawer.value = false
  isTazkiyaOpen.value = true
}

const indexDrawerState = computed(() => store.getIndexDrawer)

const toggleIndexDrawer = () => {
  store.setIndexDrawer(!indexDrawerState.value)
}

const isMobile = computed(() => {
  return display.smAndDown.value
})

const isPhone = computed(() => display.xs.value)

// Desktop: always open as a slim rail that expands on hover.
// Mobile: hidden until the hamburger opens it.
watch(isMobile, (mobile) => (drawer.value = !mobile), { immediate: true })
useBackCloses(() => isMobile.value && drawer.value, () => (drawer.value = false))
// One panel over the page is enough.
watch(drawer, (isOpen) => isOpen && isMobile.value && store.setIndexDrawer(false))
watch(indexDrawerState, (isOpen) => isOpen && isMobile.value && (drawer.value = false))

const navigationItems = [
  {
    name: "home",
    route: "/",
    icon: "mdi-home-variant-outline",
    activeIcon: "mdi-home-variant",
    label: t("المنزل"),
  },
  {
    name: "sura",
    route: "/sura",
    icon: "mdi-book-open-outline",
    activeIcon: "mdi-book-open",
    label: t("السور"),
  },
  {
    name: "tarteel",
    route: "/tarteel",
    icon: "mdi-database-search-outline",
    activeIcon: "mdi-database-search",
    label: t("ترتيل"),
  },
  {
    name: "bawabat",
    route: "/bawabat",
    icon: "mdi-door",
    activeIcon: "mdi-door-open",
    label: t("بوابات"),
  },
  {
    name: "ask",
    route: "/ask",
    icon: "mdi-creation-outline",
    activeIcon: "mdi-creation",
    label: t("المساعد"),
  },
  {
    name: "sessions",
    route: "/sessions",
    icon: "mdi-bookmark-multiple-outline",
    activeIcon: "mdi-bookmark-multiple",
    label: t("الجلسات"),
  },
  {
    name: "tafsiri",
    route: "/tafsiri",
    icon: "mdi-account-outline",
    activeIcon: "mdi-account",
    label: t("تدبري"),
  },
  {
    name: "word-value",
    // The tools for numbers and sounds, apart from reading and study.
    startsGroup: true,
    route: "/word-value",
    icon: "mdi-numeric",
    activeIcon: "mdi-numeric",
    label: t("قيمة الكلمات"),
  },
  {
    name: "sura-analysis",
    route: "/sura-analysis",
    icon: "mdi-chart-box-outline",
    activeIcon: "mdi-chart-box",
    label: t("تحليل السورة"),
  },
  {
    name: "quran-sound",
    route: "/quran-sound",
    icon: "mdi-music-note-outline",
    activeIcon: "mdi-music-note",
    label: t("صوت القرآن"),
  },
  {
    name: "duality-test",
    route: "/duality",
    icon: "mdi-chart-timeline-variant",
    activeIcon: "mdi-chart-timeline-variant",
    label: t("الثنائية"),
  },
  {
    name: "thanks",
    startsGroup: true,
    route: "/thanks",
    icon: "mdi-hand-heart-outline",
    activeIcon: "mdi-hand-heart",
    label: t("شكر وعرفان"),
  },
]
</script>

<style scoped>
.brand-title {
  flex-shrink: 0;
}
.brand-title :deep(.v-toolbar-title__placeholder) {
  overflow: visible;
}
.session-title {
  max-width: 140px;
}
</style>
