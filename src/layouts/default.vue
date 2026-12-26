<template>
  <div class="d-flex flex-column h-screen">
    <AppNav v-if="activeRoute !== 'home'" />
    <v-main class="flex-grow-1">
      <router-view />
    </v-main>
  </div>
</template>

<script setup>
import { computed } from "vue"
import { useRouter } from "vue-router"
import { useReturn } from "@/hooks/useWayBack"

const router = useRouter()

const activeRoute = computed(() => router.currentRoute.value.name)

// Back on a page that scrolls as a whole: to where the reader was on it.
useReturn("page", { scroll: [".page-scroll"] })
</script>
