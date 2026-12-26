<template>
  <div class="d-flex flex-column h-screen">
    <AppNav />
    <v-main class="flex-grow-1">
      <router-view />
      <Tazkiya />
    </v-main>
    <NoteUndo />
    <v-snackbar :model-value="!!store.notice" :timeout="6000" @update:model-value="store.notice = ''">{{ store.notice }}</v-snackbar>
  </div>
</template>

<script setup>
import { useReturn } from "@/hooks/useWayBack"
import { useStore } from "@/stores/appStore"
import NoteUndo from "@/components/App/NoteUndo.vue"
import Tazkiya from "@/components/App/Tazkiya.vue"

const store = useStore()

// Back on a page that scrolls as a whole: to where the reader was on it.
useReturn("page", { scroll: [".page-scroll"] })
</script>
