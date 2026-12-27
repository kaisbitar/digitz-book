/**
 * router/index.ts
 *
 * Automatic routes for `./src/pages/*.vue`
 */

// Composables
import { createRouter, createWebHistory } from "vue-router/auto"
import { setupLayouts } from "virtual:generated-layouts"
import { useAuthStore } from "@/stores/authStore"
import { useDataStore } from "@/stores/dataStore"
import { watchHistory } from "@/hooks/useWayBack"
import { processSuraNavigation } from "./utils"
const routes = [
  {
    path: "/",
    name: "home",
    component: () => import("@/pages/Home"),
  },
  {
    path: "/internal",
    name: "internal",
    children: [
      {
        path: "stats",
        name: "stats",
        component: () => import("@/components/Internal/Stats.vue"),
      },
      {
        path: "ai-expose",
        name: "ai-expose",
        component: () => import("@/components/Internal/Ai/ai.vue"),
      },
    ],
  },
  {
    path: "/sura/:suraNumber?/:verseIndex?",
    name: "sura",
    component: () => import("@/pages/Sura"),
    beforeEnter: async (to, from, next) => {
      if (!to.params.suraNumber) {
        next()
        return
      }
      await processSuraNavigation(to)
      next()
    },
  },
  {
    path: "/tarteel",
    name: "tarteel",
    component: () => import("@/pages/Tarteel"),
  },
  {
    path: "/bawabat",
    name: "bawabat",
    component: () => import("@/pages/Bawabat.vue"),
  },
  {
    path: "/ask",
    name: "ask",
    component: () => import("@/pages/Ask.vue"),
  },
  {
    path: "/sessions",
    name: "sessions",
    component: () => import("@/pages/Sessions.vue"),
  },
  {
    path: "/letters",
    name: "letters",
    component: () => import("@/pages/Letters.vue"),
  },
  {
    path: "/thanks",
    name: "thanks",
    component: () => import("@/pages/Thanks.vue"),
  },
  {
    path: "/tafsiri",
    name: "tafsiri",
    component: () => import("@/pages/Tafsiri"),
  },
  {
    path: "/word-value",
    name: "word-value",
    component: () => import("@/pages/WordValue.vue"),
  },
  {
    path: "/sura-analysis/:suraNumber?",
    name: "sura-analysis",
    component: () => import("@/pages/SuraAnalysis.vue"),
  },
  {
    path: "/quran-sound",
    name: "quran-sound",
    component: () => import("@/pages/QuranSound.vue"),
  },
  {
    path: "/login",
    name: "Login",
    component: () => import("@/components/Auth/LoginForm.vue"),
    meta: { requiresGuest: true },
  },
  {
    path: "/duality",
    name: "duality-test",
    component: () => import("@/components/Tarkeem/Tarkeem.vue"),
  },
  // An address that does not exist.
  { path: "/:rest(.*)*", redirect: { name: "home" } },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: setupLayouts(routes),
})

watchHistory(router)

// Add navigation guard
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()

  if (to.meta.requiresGuest && authStore.isAuthenticated) {
    next({ name: "home" })
  } else {
    next()
  }
})

// Workaround for https://github.com/vitejs/vite/issues/11804
// Chrome, Firefox and Safari each say it in their own words, and Vite for a style.
const NOT_LOADED =
  /dynamically imported module|Importing a module script failed|Unable to preload|error loading/i
router.onError((err, to) => {
  if (NOT_LOADED.test(err?.message || "")) {
    if (!localStorage.getItem("vuetify:dynamic-reload")) {
      console.log("Reloading page to fix dynamic import error")
      localStorage.setItem("vuetify:dynamic-reload", "true")
      location.assign(router.resolve(to.fullPath).href)
    } else {
      console.error("Dynamic import error, reloading page did not fix it", err)
      useDataStore().pageFailed = true
    }
  } else {
    console.error(err)
  }
})

router.isReady().then(() => {
  localStorage.removeItem("vuetify:dynamic-reload")
})

export default router
