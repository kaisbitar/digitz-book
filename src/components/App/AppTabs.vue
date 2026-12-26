<template>
  <div class="d-flex w-100">
    <v-card elevation="0" class="bg-background w-100">
      <v-tabs
        align-tabs="center"
        mobile
        class="bg-background"
        v-model="computedTab"
      >
        <v-tab
          v-for="(item, index) in tabs"
          :key="index"
          :value="item.name"
          :class="computedTab === item.name ? 'bg-surface' : undefined"
        >
          <v-icon
            class="me-2"
            size="30"
            v-if="item.icon"
            :icon="computedTab === item.name ? item.activeIcon : item.icon"
          ></v-icon>
          <span class="tab-label">{{ item.title }}</span>
        </v-tab>
      </v-tabs>
    </v-card>
  </div>
</template>

<script setup>
const props = defineProps({
  tabs: {
    type: Array,
    required: true,
  },
  activeTab: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(["update:activeTab"])

const computedTab = computed({
  get: () => props.activeTab,
  set: (newValue) => emit("update:activeTab", newValue),
})
</script>

<style scoped>
:deep(.v-tab__slider) {
  display: none;
}

:deep(.v-tab:not(.v-tab--selected)) {
  opacity: 0.45;
}

/* On a phone the five tabs share the width, each with its name under it. */
@media (max-width: 600px) {
  .v-tabs {
    height: 52px !important;
  }
  :deep(.v-slide-group__content) {
    width: 100%;
  }
  :deep(.v-tab) {
    flex: 1 1 0;
    min-width: 0 !important;
    height: 52px !important;
    padding: 0 2px;
  }
  :deep(.v-btn__content) {
    flex-direction: column;
    gap: 2px;
  }
  :deep(.v-icon) {
    margin: 0 !important;
    font-size: 24px;
  }
  .tab-label {
    font-size: 0.7rem;
    line-height: 1.2;
  }
}

/* A phone on its side: leave the height to the text. */
@media (max-height: 480px) {
  .v-tabs {
    height: 36px !important;
  }
  :deep(.v-tab) {
    height: 36px !important;
  }
  :deep(.v-icon) {
    font-size: 22px;
  }
}
</style>
