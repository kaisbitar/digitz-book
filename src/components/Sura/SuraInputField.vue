<template>
  <v-card
    elevation="0"
    class="d-flex SuraInputField bg-background flex-grow-0 flex-shrink"
  >
    <div class="py-1 flex-grow-1" style="min-width: 0">
      <AppInputField
        v-model="localSearch"
        :fieldPlaceHolder="placeholderText"
        :hasError="hasError"
        :hasSuccess="hasSuccess"
        variant="outlined"
        @update:modelValue="onInput"
        @keydown:enter="onEnter"
      >
        <template v-slot:append-inner-input-items>
          <!-- The matches in this sura, so nothing without a word. -->
          <template v-if="localSearch">
            <span v-if="hasError" class="text-caption text-no-wrap">{{ t('ليست في هذا النص') }}</span>
            <span v-else-if="isPart" class="text-caption text-no-wrap me-1" :title="t('ليست كلمة قائمة بذاتها في هذا النص')">{{ t('جزء من كلمة') }}</span>
            <bdi v-if="!hasError" dir="ltr">{{ inputIndex > 0 ? `${inputIndex}/${badgeContent}` : badgeContent }}</bdi>
            <v-divider vertical class="mx-1" />
            <v-btn
              icon="mdi-chevron-up"
              variant="text"
              size="small"
              :disabled="hasError"
              :aria-label="t('الموضع السابق')"
              @click="emit('navigate-up')"
            />
            <v-btn
              icon="mdi-chevron-down"
              variant="text"
              size="small"
              :disabled="hasError"
              :aria-label="t('الموضع التالي')"
              @click="emit('navigate-down')"
            />
          </template>
        </template>
      </AppInputField>
    </div>
  </v-card>
</template>

<script setup>
import { computed, ref, watch } from "vue"
import { t } from "@/i18n"

const props = defineProps({
  search: String,
  placeholderText: String,
  badgeContent: String,
  inputIndex: Number,
  // Found only inside other words.
  isPart: Boolean,
})

const emit = defineEmits(["update:search", "enter", "navigate-up", "navigate-down"])

const localSearch = ref(props.search || "")
const hasWord = computed(() => !!(localSearch.value || "").trim())
const hasError = computed(() => hasWord.value && !(parseInt(props.badgeContent) > 0))
const hasSuccess = computed(() => hasWord.value && !hasError.value)

watch(
  () => props.search,
  (newValue) => {
    localSearch.value = newValue
  },
)

const onInput = (value) => {
  localSearch.value = value
  emit("update:search", value || "")
}

const onEnter = () => {
  emit("enter", localSearch.value)
}
</script>

<style scoped></style>
