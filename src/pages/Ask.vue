<template>
  <v-container class="ask-page pa-2">
    <v-card variant="outlined" class="h-100 d-flex flex-column">
      <AssistantPanel :question="question" @asked="onAsked" />
    </v-card>
  </v-container>
</template>

<script setup>
import { computed } from "vue"
import { useRoute, useRouter } from "vue-router"
import AssistantPanel from "@/components/Assistant/AssistantPanel.vue"

const route = useRoute()
const router = useRouter()
const question = computed(() => String(route.query.q || ""))
const onAsked = (q) => router.replace({ query: { q } })
</script>

<style scoped>
.ask-page {
  height: calc(100vh - 64px);
  max-width: 860px;
}
</style>
