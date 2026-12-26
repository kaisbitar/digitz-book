<!-- The bar while verses are being chosen in the text: how many, copy, share, done. -->
<template>
  <div class="bar d-flex align-center ga-1 ps-4 pe-2" role="group" :aria-label="t('تحديد الآيات')">
    <span role="status" class="text-body-2">{{ passage ? passage.title : t("اضغط على أول آية، ثم على آخر آية.") }}</span>
    <v-spacer />
    <v-btn v-if="passage" size="small" variant="flat" color="primary" :prepend-icon="isCopied ? 'mdi-check' : 'mdi-content-copy'" :disabled="!canShare" @click="copy(passage.text)">
      {{ isCopied ? t("تم النسخ") : t("انسخ") }}
    </v-btn>
    <ShareMenu v-if="passage" :passage="passage" :label="t('شارك الآيات')" />
    <v-btn icon="mdi-close" size="small" variant="text" :aria-label="t('إنهاء التحديد')" :title="t('إنهاء التحديد')" @click="emit('close')" />
  </div>
</template>

<script setup>
import { computed } from "vue"
import { t } from "@/i18n"
import ShareMenu from "@/components/Verse/ShareMenu.vue"
import { useVerseShare } from "@/hooks/useVerseShare"

// Numbers in the Quran, or null while nothing is chosen.
const props = defineProps({ range: { type: Object, default: null } })
const emit = defineEmits(["close"])
const { isCopied, canShare, copy, passage: passageOf } = useVerseShare()
const passage = computed(() => props.range && passageOf(props.range.from, props.range.to))
</script>

<style scoped>
.bar {
  position: sticky;
  bottom: -24px;
  z-index: 3;
  min-height: 52px;
  margin-top: 16px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.2);
  border-radius: 26px;
  font-size: 0.9rem;
  background: rgb(var(--v-theme-surface));
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.18);
}
</style>
