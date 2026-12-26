<template>
  <v-navigation-drawer>
    <v-list nav>
      <template v-for="item in navigationItems" :key="item.route">
      <v-divider v-if="item.startsGroup" class="my-1" />
      <v-list-item
        :active="activeRoute === item.name"
        color="primary"
        @click="$emit('navigateTo', item.route)"
      >
        <template v-slot:prepend>
          <v-icon>
            {{ activeRoute === item.name ? item.activeIcon : item.icon }}
          </v-icon>
        </template>
        <v-list-item-title>{{ item.label }}</v-list-item-title>
      </v-list-item>
      </template>

      <v-divider class="my-1"></v-divider>
    </v-list>
    <AppNavDropDown :components="[ThemeOptions]" />
    <v-list nav class="py-0">
      <v-list-item
        prepend-icon="mdi-translate"
        :title="isEnglish ? 'العربية' : 'English'"
        @click="setLocale(isEnglish ? 'ar' : 'en')"
      />
    </v-list>
  </v-navigation-drawer>
</template>

<script setup>
import ThemeOptions from "./AppTheme.vue"
import { isEnglish, setLocale } from "@/i18n"

defineProps([
  "activeRoute",
  "navigationItems",
  "isRail",
  "isPermanent",
  "isTemporary",
  "drawer",
])
defineEmits(["navigateTo"])
</script>

<style scoped></style>
