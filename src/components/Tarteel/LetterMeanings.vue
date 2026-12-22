<template>
  <v-list v-if="rootLetters.length" border rounded>
    <v-list-item
      v-for="(item, index) in rootLetters"
      :key="item.letter"
      :link="false"
      :ripple="false"
      class="py-4"
    >
      <div class="d-flex align-center ga-3 mb-2">
        <span class="text-h6">{{ item.letter }}</span>
        <span class="text-medium-emphasis">{{ item.name }}</span>
      </div>
      <div>{{ item.meaning }}</div>
      <v-divider v-if="index < rootLetters.length - 1" class="mt-4" />
    </v-list-item>
  </v-list>
</template>

<script setup>
import { computed } from "vue"
import { lettersOf } from "@/assets/letterMeanings"

const props = defineProps({
  root: {
    type: String,
    default: "",
  },
})

const rootLetters = computed(() => lettersOf(props.root))
</script>
