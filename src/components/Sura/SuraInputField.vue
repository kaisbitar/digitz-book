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
            <span v-if="inputIndex > 0">
              <bdi dir="ltr">{{ inputIndex }}/{{ badgeContent }}</bdi>
            </span>
            <v-divider v-if="inputIndex > 0" vertical class="mx-1" />
            <v-btn
              icon="mdi-chevron-up"
              variant="text"
              size="small"
              :aria-label="t('الموضع السابق')"
              @click="emit('navigate-up')"
            />
            <v-btn
              icon="mdi-chevron-down"
              variant="text"
              size="small"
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
import { ref, watch, nextTick } from "vue"
import { t } from "@/i18n"

const props = defineProps({
  search: String,
  placeholderText: String,
  badgeContent: String,
  inputIndex: Number,
})

const emit = defineEmits(["update:search", "enter", "navigate-up", "navigate-down"])

const localSearch = ref(props.search || "")
const hasError = ref(false)
const hasSuccess = ref(false)

watch(
  () => props.search,
  (newValue) => {
    localSearch.value = newValue
  },
)

const onInput = async (value) => {
  localSearch.value = value
  emit("update:search", value)

  if (!value.trim()) {
    hasError.value = false
    hasSuccess.value = false
    return
  }

  nextTick(() => {
    if (parseInt(props.badgeContent) > 0) {
      hasError.value = false
      hasSuccess.value = true
      return
    }
    hasError.value = true
    hasSuccess.value = false
  })
}

const onEnter = () => {
  emit("enter", localSearch.value)
}
</script>

<style scoped></style>
