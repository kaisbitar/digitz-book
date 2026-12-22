<!--
  A placeholder for the future assistant (issue #61). No model is connected:
  it shows where a question and its answer will go, and never invents one.
-->
<template>
  <div class="assistant d-flex flex-column h-100">
    <div class="flex-grow-1 overflow-y-auto pa-3 d-flex flex-column ga-3">
      <v-alert type="info" variant="tonal" density="compact" class="flex-grow-0 flex-shrink-0">
        {{ t("المساعد غير متصل بعد. هذا تصميم أولي لشكله.") }}
      </v-alert>

      <template v-if="asked">
        <div class="bubble question align-self-start" dir="auto">{{ asked }}</div>
        <div class="bubble answer">
          <div class="text-caption text-medium-emphasis mb-2">
            {{ t("هنا سيظهر الجواب") }}
          </div>
          <v-skeleton-loader type="paragraph" boilerplate />
          <div class="text-caption text-medium-emphasis mt-2 mb-1">
            {{ t("الآيات التي يستند إليها الجواب") }}
          </div>
          <div class="d-flex ga-2">
            <v-chip v-for="n in 3" :key="n" size="small" variant="outlined" disabled>
              {{ t("سورة : آية") }}
            </v-chip>
          </div>
        </div>
      </template>

      <template v-else>
        <div class="text-body-2 text-medium-emphasis">
          {{ t("اسأل عن موضوع في القرآن، مثلًا:") }}
        </div>
        <v-chip
          v-for="example in examples"
          :key="example"
          variant="outlined"
          class="example align-self-start"
          @click="ask(example)"
        >
          {{ example }}
        </v-chip>
      </template>
    </div>

    <v-text-field
      v-model="draft"
      class="flex-grow-0 pa-2"
      :placeholder="t('اكتب سؤالك...')"
      :aria-label="t('اكتب سؤالك...')"
      density="compact"
      variant="outlined"
      :dir="draft ? 'auto' : undefined"
      hide-details
      @keydown.enter="ask(draft)"
    >
      <template #append-inner>
        <v-btn
          icon="mdi-send"
          size="x-small"
          variant="text"
          :aria-label="t('إرسال')"
          @click="ask(draft)"
        />
      </template>
    </v-text-field>
  </div>
</template>

<script setup>
import { ref, watch } from "vue"
import { t } from "@/i18n"

const props = defineProps({ question: { type: String, default: "" } })
const emit = defineEmits(["asked"])

const examples = [
  t("كيف ورد مفهوم الحمد في القرآن؟"),
  t("ما علاقة الصبر بالصلاة؟"),
  t("أين يُخاطَب الإنسان مباشرة؟"),
]

const asked = ref(props.question)
const draft = ref("")
watch(
  () => props.question,
  (value) => (asked.value = value),
)

const ask = (value) => {
  const text = String(value || "").trim()
  if (!text) return
  asked.value = text
  draft.value = ""
  emit("asked", text)
}
</script>

<style scoped>
.assistant {
  min-height: 0;
}
.bubble {
  border-radius: 12px;
  padding: 10px 14px;
}
.question {
  background: rgb(var(--v-theme-active-row));
}
.answer {
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
}
.example {
  height: auto;
  min-height: 32px;
  white-space: normal;
}
</style>
