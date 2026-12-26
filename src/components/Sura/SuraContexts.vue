<template>
  <div class="d-flex flex-column align-center ga-2">
    <div class="context-switch">
      <v-switch
        :model-value="shown"
        :aria-label="t('إظهار السياقات')"
        true-icon="mdi-layers"
        false-icon="mdi-layers-off-outline"
        color="primary"
        density="compact"
        hide-details
        inset
        @update:model-value="emit('update:shown', $event)"
      />
      <div class="context-label">{{ t('السياقات') }}</div>
      <v-tooltip activator="parent" location="bottom">
        {{ shown ? t("إخفاء السياقات") : t("إظهار السياقات") }}
      </v-tooltip>
    </div>

    <component :is="isNarrow ? VBottomSheet : VMenu" v-model="isOpen" v-bind="isNarrow ? {} : { closeOnContentClick: false }">
      <template #activator="{ props: menuProps }">
        <v-badge :model-value="!!thread" dot color="primary">
          <v-btn
            v-bind="menuProps"
            icon
            variant="tonal"
            size="small"
            :aria-label="t('سياقات السورة: السياق العام والتوزيع والأنبياء والنداء')"
            :title="t('السياق العام')"
          >
            <span class="mini-pie" :style="{ background: miniPie }" />
          </v-btn>
        </v-badge>
      </template>
      <v-card
        :width="isNarrow ? undefined : 420"
        max-height="80vh"
        @keydown.enter.stop
      >
        <!-- One box: in a sheet the card would squeeze its parts, and the tabs away. -->
        <div class="pa-4 overflow-y-auto">
        <v-tabs v-model="tab" density="compact" grow class="mb-2">
          <v-tab value="general">{{ t('السياق العام') }}</v-tab>
          <v-tab value="chart">{{ t('التوزيع') }}</v-tab>
          <v-tab value="threads" :aria-label="t('الأنبياء والنداء')">{{ isNarrow || isEnglish ? t('الأنبياء') : t('الأنبياء والنداء') }}</v-tab>
        </v-tabs>

        <v-window v-model="tab">
          <v-window-item value="general">
            <SuraGeneral :sura="sura" @go-to-verse="onGoToVerse" />
          </v-window-item>

          <v-window-item value="chart">
            <SuraContextsPie :themes="themes" @go-to-verse="onGoToVerse" />
          </v-window-item>

          <v-window-item value="threads">
            <SuraThreadsMap
              :passages="passages"
              :thread="thread"
              @follow="onFollow"
              @go-to-verse="onGoToVerse"
            />
            <v-switch
              :model-value="store.getShowContextMarks"
              :label="t('الأسماء في هامش النص')"
              color="primary"
              density="compact"
              hide-details
              inset
              class="mt-2"
              @update:model-value="store.setShowContextMarks($event)"
            />
            <v-btn
              size="small"
              variant="tonal"
              prepend-icon="mdi-book-search-outline"
              class="mt-1"
              @click="openQuranSearch"
            >
              {{ t('في القرآن كله') }}
            </v-btn>
          </v-window-item>
        </v-window>

        <v-divider class="my-3" />
        <div class="text-caption text-medium-emphasis">
          {{ t('هذه قراءة أولية مفتوحة للتدبر، وليست تفسيرًا نهائيًا.') }}
        </div>
        </div>
      </v-card>
    </component>

  </div>
</template>

<script setup>
import { isEnglish, t } from "@/i18n"
import { computed, ref } from "vue"
import { useDisplay } from "vuetify"
import { VBottomSheet, VMenu } from "vuetify/components"
import { useStore } from "@/stores/appStore"
import { groupByTheme } from "@/assets/suraContexts"
import SuraGeneral from "@/components/Sura/SuraGeneral.vue"
import SuraContextsPie from "@/components/Sura/SuraContextsPie.vue"
import SuraThreadsMap from "@/components/Sura/SuraThreadsMap.vue"

const props = defineProps({
  passages: { type: Array, required: true },
  shown: Boolean,
  sura: { type: Number, required: true },
})
const emit = defineEmits(["update:shown", "go-to-verse", "follow", "quran"])

const store = useStore()
const isOpen = ref(false)
defineExpose({ open: () => (isOpen.value = true) })
// On a phone the window comes from below, wherever in the sura the reader is.
const { width, height } = useDisplay()
const isNarrow = computed(() => width.value <= 600 || height.value <= 480)
const tab = ref("general")
const themes = computed(() => groupByTheme(props.passages))
const thread = computed(() => store.getContextThread)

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

const onFollow = (next) => {
  isOpen.value = false
  emit("follow", next)
}

const openQuranSearch = () => {
  isOpen.value = false
  emit("quran")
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
