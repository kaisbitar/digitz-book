<template>
  <div class="input-field-container">
    <v-text-field
      v-bind="$attrs"
      :model-value="modelValue"
      :placeholder="fieldPlaceHolder"
      :aria-label="fieldPlaceHolder"
      single-line
      :color="hasSuccess ? 'success' : 'primary'"
      :error="hasError"
      density="compact"
      :autofocus="autoFocus"
      hide-details
      @click:clear="handleClear"
      @update:model-value="handleInput"
      @keydown.enter.prevent="$emit('keydown:enter', modelValue)"
      @keydown.backspace="$emit('keydown:backspace')"
      @focus="$emit('focus')"
    >
      <template v-slot:append-inner>
        <slot name="append-inner-input-items"></slot>
        <v-btn
          v-if="modelValue"
          icon="mdi-close"
          size="x-small"
          variant="text"
          class="close-btn"
          :aria-label="t('امسح')"
          @click="handleClear"
        />
      </template>

      <template v-slot:append>
        <slot name="append-input-items"></slot>
        <v-btn
          v-if="closable"
          icon="mdi-close"
          size="x-small"
          variant="text"
          @click="$emit('close')"
        />
      </template>
    </v-text-field>
    <div class="menu-container">
      <slot></slot>
    </div>
  </div>
</template>

<script setup>
import { t } from "@/i18n"

const props = defineProps({
  modelValue: {
    type: String,
    default: "",
  },
  fieldPlaceHolder: {
    type: String,
    required: true,
  },
  dataToShow: {
    type: [Number, String],
    default: "",
  },
  type: {
    type: String,
    default: "primary",
  },
  hasError: {
    type: Boolean,
    default: false,
  },
  hasSuccess: {
    type: Boolean,
    default: false,
  },
  // Off: a focused field opens the keyboard over the page on a phone.
  autoFocus: {
    type: Boolean,
    default: false,
  },
  closable: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits([
  "update:modelValue",
  "clear",
  "focus",
  "keydown:enter",
  "keydown:backspace",
  "close",
])

const handleClear = () => {
  emit("clear")
  emit("update:modelValue", "")
}

const handleInput = (value) => {
  emit("update:modelValue", value)
}
</script>

<style scoped>
.close-btn {
  cursor: pointer;
  margin-inline-start: 4px;
}
</style>
