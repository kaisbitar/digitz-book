<!--
  The conversation with the assistant (issue #61). The model is called by our
  API. Without a key there, it says so and shows no answer.
-->
<template>
  <div v-if="!auth.isAuthenticated" class="pa-3">
    <LoginNotice>{{ t("المساعد متاح بعد تسجيل الدخول.") }}</LoginNotice>
  </div>
  <div v-else class="assistant d-flex flex-column h-100">
    <div ref="scroller" class="conversation flex-grow-1 overflow-y-auto pa-3 d-flex flex-column ga-3">
      <v-alert
        v-if="store.connected === false"
        type="info"
        variant="tonal"
        density="compact"
        class="flex-grow-0 flex-shrink-0"
      >
        {{ t("المساعد غير متصل بعد.") }}
      </v-alert>

      <template v-for="(message, i) in store.messages" :key="i">
        <div v-if="message.role === 'user'" class="question align-self-start" dir="auto">
          {{ message.content }}
        </div>
        <div v-else class="flex-shrink-0" :style="i === store.messages.length - 1 ? { minHeight: `${room}px` } : undefined">
          <AssistantAnswer
            v-if="message.content"
            :content="message.content"
            :sources="message.sources"
          />
          <div v-if="message.stopped" class="text-caption text-medium-emphasis mt-1">
            {{ t("أوقفتَ الجواب.") }}
          </div>
          <div v-if="message.cut" class="text-caption text-medium-emphasis mt-1">
            {{ t("انقطع الجواب عند حدّ الطول.") }}
          </div>
          <v-alert
            v-if="message.error"
            type="warning"
            variant="tonal"
            density="compact"
            class="mt-1"
          >
            {{ errorText(message.error) }}
          </v-alert>
          <v-btn
            v-if="(message.error || message.stopped) && i === store.messages.length - 1"
            size="small"
            variant="text"
            prepend-icon="mdi-refresh"
            @click="store.retry()"
          >
            {{ t("أعد المحاولة") }}
          </v-btn>
          <div v-if="store.loading && i === store.messages.length - 1" class="d-flex align-center ga-2 text-body-2 text-medium-emphasis mt-1">
            <v-progress-circular indeterminate size="16" width="2" />
            {{ progress }}
          </div>
        </div>
      </template>

      <!-- A question left without an answer, for example by a reload. -->
      <v-btn
        v-if="!store.loading && store.messages.at(-1)?.role === 'user'"
        size="small"
        variant="text"
        class="align-self-start"
        prepend-icon="mdi-refresh"
        @click="store.retry()"
      >
        {{ t("أعد المحاولة") }}
      </v-btn>

      <!-- Always there, so that a screen reader hears the change. -->
      <div class="d-sr-only" role="status">{{ store.loading ? progress : "" }}</div>

      <template v-if="!store.messages.length">
        <div class="text-body-2 text-medium-emphasis">
          {{ t("اسأل عن موضوع في القرآن، مثلًا:") }}
        </div>
        <v-chip
          v-for="example in examples"
          :key="example"
          variant="outlined"
          class="example align-self-start"
          :disabled="store.connected === false"
          @click="send(example)"
        >
          {{ example }}
        </v-chip>
      </template>
    </div>

    <div v-if="store.putAside" class="d-flex align-center ga-2 px-3 text-body-2">
      {{ t("بدأتَ محادثة جديدة.") }}
      <v-btn size="small" variant="tonal" @click="store.bringBack()">{{ t("أعد السابقة") }}</v-btn>
    </div>
    <div v-if="store.waiting" class="px-3 text-body-2 text-medium-emphasis" aria-live="polite">
      {{ t("يُرسَل بعد هذا الجواب:") }} <bdi>{{ store.waiting }}</bdi>
    </div>
    <div v-if="store.messages.length" class="d-flex justify-end px-2">
      <v-btn size="small" variant="text" prepend-icon="mdi-plus" @click="store.startAnew()">
        {{ t("محادثة جديدة") }}
      </v-btn>
    </div>

    <v-textarea
      v-model="draft"
      class="flex-grow-0 pa-2"
      :placeholder="t('اكتب سؤالك...')"
      :aria-label="t('اكتب سؤالك...')"
      density="compact"
      variant="outlined"
      rows="1"
      max-rows="4"
      auto-grow
      :counter="isLong ? MAX_QUESTION : false"
      :error-messages="draft.length > MAX_QUESTION ? t('السؤال أطول من المسموح.') : ''"
      :dir="draft ? 'auto' : undefined"
      :hide-details="!isLong"
      @keydown.enter.exact="onEnter"
    >
      <template #append-inner>
        <v-btn
          v-if="store.loading"
          icon="mdi-stop"
          size="x-small"
          variant="text"
          :aria-label="t('إيقاف')"
          @click="store.stop()"
        />
        <v-btn
          v-else
          icon="mdi-send"
          size="x-small"
          variant="text"
          :disabled="!canSend || store.connected === false"
          :aria-label="t('إرسال')"
          @click="send(draft)"
        />
      </template>
    </v-textarea>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from "vue"
import { useReturn } from "@/hooks/useWayBack"
import { t } from "@/i18n"
import { MAX_QUESTION } from "@/utils/questions"
import { useAssistantStore } from "@/stores/assistantStore"
import { useAuthStore } from "@/stores/authStore"
import LoginNotice from "@/components/Auth/LoginNotice.vue"
import AssistantAnswer from "@/components/Assistant/AssistantAnswer.vue"

// The word the reader is looking at, when the panel sits beside search results.
const props = defineProps({ word: { type: String, default: "" } })

const store = useAssistantStore()
const auth = useAuthStore()
const draft = ref("")
// The count shows only when it matters.
const isLong = computed(() => draft.value.length > MAX_QUESTION * 0.8)
const canSend = computed(() => !!draft.value.trim() && draft.value.length <= MAX_QUESTION)
const scroller = ref(null)

const examples = computed(() => [
  ...(props.word ? [t("كيف وردت كلمة {word} في القرآن؟", { word: props.word })] : []),
  t("كيف ورد مفهوم الحمد في القرآن؟"),
  t("ما علاقة الصبر بالصلاة؟"),
  t("أين يُخاطَب الإنسان مباشرة؟"),
])

const PROGRESS = {
  get_verses: t("يقرأ الآيات…"),
  search_words: t("يبحث في الآيات…"),
  search_root: t("يبحث في الآيات…"),
  root_meaning: t("ينظر في معجم ابن فارس…"),
  web_search: t("يبحث في الويب…"),
  read_page: t("يقرأ صفحة…"),
}
const progress = computed(() => PROGRESS[store.tool] || t("يكتب…"))

const ERRORS = {
  not_connected: t("المساعد غير متصل بعد."),
  unreachable: t("تعذّر الوصول إلى الخادم. تحقّق من اتصالك."),
  server: t("في الخادم خللٌ الآن. حاول لاحقًا."),
  rate_limited: t("بلغتَ حدّ الأسئلة الآن. حاول لاحقًا."),
  too_long: t("السؤال أطول من المسموح."),
  timeout: t("تأخّر الجواب كثيرًا."),
  empty: t("لم يصل جواب."),
}
const errorText = (code) => ERRORS[code] || t("تعذّر الحصول على جواب من مزوّد الخدمة.")

const send = (value) => {
  if (!String(value).trim() || String(value).length > MAX_QUESTION || store.waiting) return
  draft.value = ""
  store.ask(value)
}

// Enter sends; Shift+Enter makes a new line. Not while an input method composes.
const onEnter = (event) => {
  if (event.isComposing) return
  event.preventDefault()
  send(draft.value)
}

// The newest question goes to the top, and the answer grows under it in sight; the
// reader scrolls on themselves. `room` is the space left there for the answer.
const room = ref(0)
const LINE = 40
watch(
  () => store.messages.length,
  async (now, before) => {
    if (now < before) room.value = 0
    await nextTick()
    const box = scroller.value
    const question = [...(box?.querySelectorAll(".question") || [])].at(-1)
    if (!question) return
    if (before) room.value = Math.max(0, box.clientHeight - question.offsetHeight - LINE)
    await nextTick()
    box.scrollTo({ top: question.offsetTop - box.offsetTop - 8, behavior: before ? "smooth" : "auto" })
  },
)

// From a verse of the answer back to the answer.
useReturn("assistant", { scroll: [".conversation"], state: { draft } })
onMounted(store.checkConnection)
</script>

<style scoped>
.assistant {
  min-height: 0;
}
.question {
  border-radius: 12px;
  padding: 10px 14px;
  background: rgb(var(--v-theme-active-row));
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.example {
  height: auto;
  min-height: 32px;
  white-space: normal;
}
</style>
