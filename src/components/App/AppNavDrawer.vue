<template>
  <v-navigation-drawer ref="drawer" @update:rail="onRail">
    <!-- Lower lines beside a mouse, so that all of them fit a laptop. -->
    <v-list nav role="group" :aria-label="t('الصفحات')" :density="mobile ? 'default' : 'compact'">
      <template v-for="item in navigationItems" :key="item.route">
        <v-divider v-if="item.startsGroup" class="my-1" />
        <v-list-item
          role="link"
          :aria-label="item.label"
          :active="activeRoute === item.name"
          :aria-current="activeRoute === item.name ? 'page' : undefined"
          color="primary"
          @click="$emit('navigateTo', item.route)"
        >
          <template v-slot:prepend>
            <v-icon>{{ activeRoute === item.name ? item.activeIcon : item.icon }}</v-icon>
          </template>
          <v-list-item-title>{{ item.label }}</v-list-item-title>
        </v-list-item>
      </template>
    </v-list>

    <!-- Always in sight, however low the window is. -->
    <template #append>
      <v-divider />
      <v-list v-if="withAccount" nav density="compact" role="group" :aria-label="t('حسابك')"><AccountMenu as-list /></v-list>
      <v-list v-model:opened="opened" nav role="group" :aria-label="t('المظهر واللغة')" :density="mobile ? 'default' : 'compact'">
        <v-list-group value="look">
          <template #activator="{ props: activator }">
            <v-list-item v-bind="activator" role="button" :aria-expanded="opened.includes('look')" prepend-icon="mdi-theme-light-dark" :title="t('المظهر')" />
          </template>
          <div class="ps-4"><ThemeOptions /></div>
        </v-list-group>
        <v-list-item
          role="button"
          prepend-icon="mdi-translate"
          :title="isEnglish ? 'العربية' : 'English'"
          @click="setLocale(isEnglish ? 'ar' : 'en')"
        />
        <!-- On a wide screen it has its own button, bottom left. -->
        <v-list-item v-if="mobile" role="button" prepend-icon="mdi-sprout-outline" :title="t('تزكية')" :subtitle="t('أبلغ عن خطأ أو اقترح تحسينًا')" @click="$emit('tazkiya')" />
      </v-list>
    </template>
  </v-navigation-drawer>
</template>

<script setup>
import { ref, watch } from "vue"
import { useDisplay } from "vuetify"
import ThemeOptions from "./AppTheme.vue"
import AccountMenu from "@/components/Auth/AccountMenu.vue"
import { isEnglish, setLocale, t } from "@/i18n"

defineProps({
  activeRoute: { type: String, default: "" },
  navigationItems: { type: Array, required: true },
  // On a phone the header has no room for it.
  withAccount: { type: Boolean, default: false },
})
const emit = defineEmits(["navigateTo", "widen", "tazkiya"])
const { smAndDown: mobile } = useDisplay()

// Folded back to its icons, the bar starts again from the top.
const drawer = ref(null)
const opened = ref([])
// The choices have no room beside the icons: the menu opens for them.
let isSlim = !mobile.value
watch(opened, (names) => names.length && isSlim && !mobile.value && emit("widen"))
const onRail = (isRail) => {
  isSlim = isRail
  if (!isRail) return
  opened.value = []
  drawer.value?.$el?.nextElementSibling?.querySelector?.(".v-navigation-drawer__content")?.scrollTo({ top: 0 })
}
</script>

<style scoped>
/* A phone held sideways is lower than all that stands down here: it scrolls, and leaves
   room for the pages. */
:deep(.v-navigation-drawer__append) {
  max-height: 65%;
  overflow-y: auto;
}
</style>
