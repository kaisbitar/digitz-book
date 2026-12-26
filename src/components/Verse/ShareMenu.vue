<!-- Copy, or share where people share. `passage`: { text, title, url }, from useVerseShare.
     A sura has no text to copy at once, only its link. -->
<template>
  <v-menu location="bottom">
    <template #activator="{ props: activator }">
      <v-btn
        v-bind="activator"
        :icon="isCopied ? 'mdi-check' : 'mdi-share-variant-outline'"
        :size="size"
        :variant="variant"
        :color="isCopied ? 'success' : undefined"
        :aria-label="isCopied ? t('تم النسخ') : label"
        :title="label"
        :disabled="!canShare || !passage"
      />
    </template>
    <v-list density="compact" min-width="190">
      <slot />
      <v-list-item v-if="passage.text" prepend-icon="mdi-content-copy" :title="t('انسخ النص')" @click="copy(passage.text)" />
      <v-list-item prepend-icon="mdi-link-variant" :title="t('انسخ الرابط')" @click="copy(passage.url)" />
      <v-divider class="my-1" />
      <v-list-item
        v-for="place in PLACES"
        :key="place.key"
        :href="place.link(passage)"
        target="_blank"
        rel="noopener noreferrer"
        :title="place.name"
        @click="onShare(place)"
      >
        <template #prepend>
          <v-icon :icon="place.icon" />
        </template>
      </v-list-item>
    </v-list>
  </v-menu>
</template>

<script setup>
import { t } from "@/i18n"
import { PLACES, useVerseShare } from "@/hooks/useVerseShare"
import { useStore } from "@/stores/appStore"

const props = defineProps({
  passage: { type: Object, default: null },
  label: { type: String, required: true },
  size: { type: String, default: "small" },
  variant: { type: String, default: "text" },
})
const store = useStore()
const { isCopied, canShare, copy } = useVerseShare()
const onShare = async ({ isPasted, name }) => {
  if (isPasted && props.passage.text && (await copy(props.passage.text))) store.notice = t("نُسخ النص. ألصقه في {name}.", { name })
}
</script>
