<template>
  <div class="d-flex flex-column align-center ga-2">
    <div class="context-switch">
      <v-switch
        :model-value="shown"
        aria-label="إظهار السياقات"
        true-icon="mdi-layers"
        false-icon="mdi-layers-off-outline"
        color="primary"
        density="compact"
        hide-details
        inset
        @update:model-value="emit('update:shown', $event)"
      />
      <div class="context-label">السياقات</div>
      <v-tooltip activator="parent" location="bottom">
        {{ shown ? "إخفاء السياقات" : "إظهار السياقات" }}
      </v-tooltip>
    </div>

    <v-menu v-if="shown" v-model="isOpen" :close-on-content-click="false">
      <template #activator="{ props: menuProps }">
        <v-btn
          v-bind="menuProps"
          icon
          variant="tonal"
          size="small"
          aria-label="توزيع السياقات"
        >
          <span class="mini-pie" :style="{ background: miniPie }" />
        </v-btn>
      </template>
      <v-card width="380" max-width="94vw" max-height="80vh" class="pa-4 overflow-y-auto">
        <div class="font-weight-bold">سياقات السورة</div>
        <SuraContextsPie :themes="themes" @go-to-verse="onGoToVerse" />
        <div class="text-caption text-medium-emphasis mt-3">
          هذه قراءة أولية مفتوحة للتدبر، وليست تفسيرًا نهائيًا.
        </div>
      </v-card>
    </v-menu>
  </div>
</template>

<script setup>
import { computed, ref } from "vue"
import { groupByTheme } from "@/assets/suraContexts"

const props = defineProps({
  passages: { type: Array, required: true },
  shown: Boolean,
})
const emit = defineEmits(["update:shown", "go-to-verse"])

const isOpen = ref(false)
const themes = computed(() => groupByTheme(props.passages))

// The button is a small live picture of this sura's own distribution.
const miniPie = computed(() => {
  let end = 0
  const stops = themes.value.map(({ color, share }) => {
    const start = end
    end += share * 100
    return `${color} ${start}% ${end}%`
  })
  return `conic-gradient(${stops.join(", ")})`
})

const onGoToVerse = (verse) => {
  isOpen.value = false
  emit("go-to-verse", verse)
}
</script>

<style scoped>
/* Wider than the 40px tool column: overflow it so the text keeps its width. */
.context-switch {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 52px;
}

/* Vuetify leaves the icon of an off switch white on a white thumb. */
.context-switch :deep(.v-switch__thumb) {
  background-color: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-on-surface));
}

.context-label {
  font-size: 10px;
  line-height: 1.2;
}

.mini-pie {
  width: 24px;
  height: 24px;
  border-radius: 50%;
}
</style>
