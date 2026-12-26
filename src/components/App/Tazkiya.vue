<!-- تزكية: a small button on every page. On a phone it would cover the text: there it is a
     line in the menu, and stands at the end of Home. What a reader finds wrong or wishes for becomes an
     issue in our repository. The repository is public: the form says so, and shows all
     that goes along. -->
<template>
  <v-btn
    v-if="!isNarrow && !route.path.startsWith('/internal')"
    class="tazkiya"
    size="small"
    rounded="pill"
    variant="flat"
    prepend-icon="mdi-sprout-outline"
    :title="t('أبلغ عن خطأ أو اقترح تحسينًا')"
    :style="{ insetInlineEnd: `calc(var(--v-layout-${isEnglish ? 'right' : 'left'}, 0px) + 12px)` }"
    aria-haspopup="dialog"
    @click="isOpen = true"
  >
    {{ t("تزكية") }}
  </v-btn>

  <v-dialog :model-value="isOpen && !isAside" @update:model-value="isOpen = $event" max-width="520" :aria-label="t('تزكية')" scrollable>
    <v-card>
      <v-card-title class="d-flex align-center">
        <h2 class="text-h6">{{ t("تزكية") }}</h2>
        <v-spacer />
        <v-btn icon="mdi-close" size="small" variant="text" :aria-label="t('إغلاق')" @click="isOpen = false" />
      </v-card-title>

      <v-card-text class="pt-0">
        <p class="mb-3">{{ t("ساعد رُسُل على أن ينمو ويصلح: أبلغ عن خطأ أو اقترح تحسينًا.") }}</p>

        <LoginNotice v-if="!auth.isAuthenticated" opens="tazkiya">
          {{ hasExpired ? t("انتهى تسجيل دخولك. سجّل الدخول من جديد، وما كتبته باقٍ هنا.") : t("الإرسال متاح بعد تسجيل الدخول.") }}
        </LoginNotice>

        <div v-else-if="sent" role="status">
          <v-alert type="success" variant="tonal">
            {{ t("وصلت. شكرًا لك.") }}
            <a :href="sent.url" target="_blank" rel="noopener">{{ t("رقمها {n} على GitHub", { n: sent.number }) }}</a>
          </v-alert>
          <v-btn class="mt-3" variant="text" color="primary" @click="sent = null">{{ t("اكتب أخرى") }}</v-btn>
        </div>

        <v-form v-else @submit.prevent="submit">
          <v-alert v-if="isConnected === false" type="info" variant="tonal" density="compact" class="mb-3">
            {{ t("لم يُربط هذا النموذج بالمستودع بعد، فلا يمكن الإرسال الآن.") }}
          </v-alert>
          <v-btn-toggle v-model="kind" :disabled="isSending" mandatory density="comfortable" variant="outlined" color="primary" divided class="mb-3" role="group" :aria-label="t('النوع')">
            <v-btn value="fault" :aria-pressed="kind === 'fault'" prepend-icon="mdi-bug-outline">{{ t("خطأ") }}</v-btn>
            <v-btn value="wish" :aria-pressed="kind === 'wish'" prepend-icon="mdi-lightbulb-outline">{{ t("اقتراح") }}</v-btn>
          </v-btn-toggle>
          <v-textarea
            v-model="text"
            :label="prompt"
            :aria-label="prompt"
            variant="outlined"
            rows="4"
            auto-grow
            max-rows="10"
            dir="auto"
            autofocus
            :readonly="isSending"
            :counter="MAX_TEXT"
            :error-messages="text.trim().length > MAX_TEXT ? t('النص أطول من المسموح.') : ''"
          />

          <div v-if="can.speech" class="mb-2">
            <v-btn
              size="small"
              :variant="isRecording ? 'flat' : 'tonal'"
              :color="isRecording ? 'error' : 'primary'"
              :prepend-icon="isRecording ? 'mdi-stop' : 'mdi-microphone-outline'"
              :loading="isWriting"
              :disabled="isSending"
              @click="isRecording ? stop() : dictate()"
            >
              {{ isRecording ? t("أوقف التسجيل") : t("تكلّم بدل أن تكتب") }}
            </v-btn>
            <span v-if="isRecording" class="ms-3 text-body-2" role="timer">{{ clock }}</span>
            <p class="small mt-1 mb-0" role="status">
              {{ isWritten ? t("راجع ما كُتب وصحّحه قبل الإرسال: قد يخطئ السمع، خصوصًا في العامية.") : t("يكتب كلامك مزوّد الذكاء الاصطناعي، ولا نحفظ التسجيل.") }}
            </p>
          </div>

          <div v-if="can.images" class="mb-2">
            <div v-if="picture" class="d-flex align-start ga-3">
              <a :href="picture.url" target="_blank" rel="noopener" :title="t('كبّر الصورة')">
                <img :src="picture.url" class="picture" :alt="t('الصورة التي سترسلها')" />
              </a>
              <div>
                <p class="small mb-1">{{ t("انظر إليها جيدًا: تُنشر كما هي مع ما تكتبه.") }}</p>
                <v-btn size="small" variant="text" color="error" prepend-icon="mdi-delete-outline" :disabled="isSending" @click="setPicture(null)">{{ t("أزل الصورة") }}</v-btn>
              </div>
            </div>
            <div v-else class="d-flex flex-wrap ga-2">
              <v-btn v-if="canTakePicture()" size="small" variant="tonal" color="primary" prepend-icon="mdi-monitor-screenshot" :disabled="isSending" @click="shoot">
                {{ t("التقط صورة للشاشة") }}
              </v-btn>
              <v-btn size="small" :variant="canTakePicture() ? 'text' : 'tonal'" color="primary" prepend-icon="mdi-image-outline" :disabled="isSending" @click="chooser.click()">
                {{ t("اختر صورة") }}
              </v-btn>
              <input ref="chooser" type="file" accept="image/*" hidden @change="choose" />
            </div>
          </div>
          <v-checkbox v-model="isWithPlace" density="compact" hide-details color="primary" :label="t('أرسل معه مكانه في التطبيق')" />
          <ul v-if="isWithPlace" class="about text-body-2">
            <li v-for="[name, value] in about" :key="name">{{ name }}: <span dir="ltr" class="value">{{ value }}</span></li>
          </ul>
          <p class="text-body-2 mt-3 mb-0">
            {{ t("يُنشر ما تكتبه علنًا في مستودع رُسُل على GitHub، دون اسمك أو بريدك. فلا تكتب فيه ما هو خاص.") }}
          </p>
          <v-alert v-if="error" ref="problem" type="error" variant="tonal" density="compact" class="mt-3">{{ ERRORS[error] || ERRORS.not_sent }}</v-alert>
          <v-btn
            type="submit"
            class="mt-4"
            color="primary"
            block
            :loading="isSending"
            :disabled="isRecording || isWriting || !text.trim() || text.trim().length > MAX_TEXT || isConnected === false"
          >
            {{ t("أرسل") }}
          </v-btn>
        </v-form>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { computed, nextTick, onUnmounted, ref, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useDisplay } from "vuetify"
import { isEnglish, t } from "@/i18n"
import { fetchReportStatus, sendPicture, sendReport, writeDown } from "@/api/reports"
import { canDictate, useDictation } from "@/hooks/useDictation"
import { isTazkiyaOpen } from "@/hooks/useTazkiya"
import { canTakePicture, pictureFrom, takePicture } from "@/utils/screenPicture"
import LoginNotice from "@/components/Auth/LoginNotice.vue"
import { useStore } from "@/stores/appStore"
import { useAuthStore } from "@/stores/authStore"

const MAX_TEXT = 2000 // as on the server
const ERRORS = {
  not_connected: t("لم يُربط هذا النموذج بالمستودع بعد، فلا يمكن الإرسال الآن."),
  day_full: t("بلغت الرسائل حدّ اليوم. ما كتبته باقٍ هنا، فحاول غدًا."),
  no_room: t("لا مكان للصور الآن. أرسل دون صورة."),
  rate_limited: t("أرسلت كثيرًا في وقت قصير. حاول بعد ساعة."),
  too_long: t("النص أطول من المسموح."),
  // It may have arrived: another try could make a second one.
  no_answer: t("لم يصل ردّ من GitHub. قد تكون وصلت، فانظر هناك قبل أن تعيد الإرسال."),
  not_sent: t("لم تُرسل. ما كتبته باقٍ هنا، فحاول لاحقًا."),
  too_large: t("الصورة أو التسجيل أكبر من المسموح."),
  unreadable: t("تعذّر أخذ الصورة. جرّب «اختر صورة»."),
  silent: t("لم نسمع كلامًا. جرّب مرة أخرى قرب الميكروفون."),
  not_heard: t("تعذّرت كتابة كلامك الآن. اكتبه بيدك أو حاول لاحقًا."),
  no_permission: t("لم يُسمح للمتصفح باستعمال الميكروفون."),
  no_microphone: t("لم نجد ميكروفونًا."),
  unreachable: t("تعذّر الوصول إلى الخادم. تحقّق من اتصالك."),
}

const auth = useAuthStore()
const store = useStore()
const route = useRoute()
const router = useRouter()
const { width, height, smAndDown: isNarrow } = useDisplay()

const isOpen = isTazkiyaOpen
const isConnected = ref(null)
// What is being written outlives a reload, as the change of language is one. In this tab
// only, and only for who wrote it.
const DRAFT = "RusulTazkiya"
const readDraft = () => {
  try {
    const kept = JSON.parse(sessionStorage.getItem(DRAFT) || "null")
    return kept && kept.email === auth.email ? kept : null
  } catch {
    return null
  }
}
const draft = readDraft()
const kind = ref(draft?.kind || "fault")
const text = ref(draft?.text || "")
watch([kind, text], () => {
  try {
    if (text.value.trim() && auth.email) sessionStorage.setItem(DRAFT, JSON.stringify({ email: auth.email, kind: kind.value, text: text.value }))
    else if (auth.email) sessionStorage.removeItem(DRAFT)
  } catch {
    // Then it only does not outlive the reload.
  }
})
const prompt = computed(() => (kind.value === "fault" ? t("ماذا حدث، وماذا توقّعت؟") : t("ماذا تتمنى أن ترى؟")))
const isWithPlace = ref(true)
const isSending = ref(false)
const error = ref("")
const sent = ref(null)

// The form is longer than a phone: what went wrong comes into sight.
const problem = ref(null)
watch(error, async (now) => {
  if (!now) return
  await nextTick()
  problem.value?.$el?.scrollIntoView({ block: "nearest" })
})

// What the server can take: pictures and dictation each need their own settings there.
const can = ref({ images: false, speech: false })

const picture = ref(null) // { blob, url, name }: `name` once the server has it
const chooser = ref(null)
const isAside = ref(false)
const setPicture = (blob) => {
  if (picture.value) URL.revokeObjectURL(picture.value.url)
  picture.value = blob && { blob, url: URL.createObjectURL(blob) }
}
const aPicture = async (get) => {
  error.value = ""
  try {
    const blob = await get()
    if (blob) setPicture(blob)
  } catch (failure) {
    error.value = failure.message
  }
}
// The form steps aside, so that the page itself is in the picture.
const shoot = async () => {
  await aPicture(() =>
    takePicture(async () => {
      isAside.value = true
      await new Promise((done) => setTimeout(done, 350))
    }),
  )
  // In any case: the form must never stay away.
  isAside.value = false
}
const choose = async ({ target }) => {
  const [file] = target.files
  target.value = ""
  if (file) await aPicture(() => pictureFrom(file))
}

const isWriting = ref(false)
const isWritten = ref(false)
const { isRecording, seconds, start, stop, cancel } = useDictation(
  async (recording) => {
    isWriting.value = true
    try {
      const words = await writeDown(recording, isEnglish ? "" : "ar", auth.token)
      if (!words) throw new Error("silent")
      text.value = [text.value.trim(), words].filter(Boolean).join("\n")
      isWritten.value = true
    } catch (failure) {
      fail(failure)
    } finally {
      isWriting.value = false
    }
  },
  (problem) => (error.value = problem),
)
const dictate = async () => {
  error.value = ""
  // Better to hear now that the login has ended than after speaking for two minutes.
  await auth.check()
  if (auth.isAuthenticated) start()
}
const clock = computed(() => `${Math.floor(seconds.value / 60)}:${String(Math.floor(seconds.value % 60)).padStart(2, "0")}`)
const fail = ({ message }) => {
  if (message !== "login_required") return (error.value = message)
  hasExpired.value = true
  auth.signOut()
}
const hasExpired = ref(false)
// What one person has written is not for the next one at this computer.
let writer = auth.email
watch(
  () => auth.email,
  (email) => {
    cancel()
    if (!email) return
    hasExpired.value = false
    if (writer && email !== writer) {
      text.value = ""
      setPicture(null)
      sent.value = null
    }
    writer = email
    // After a reload without a login: what this person had written before.
    const kept = !text.value && readDraft()
    if (kept) {
      kind.value = kept.kind
      text.value = kept.text
    }
  },
)
// The same report sent twice, because an answer got lost, stays one: a mark for as long as
// nothing in it changes.
let mark = ""
watch([text, kind, isWithPlace, picture], () => (mark = ""))
onUnmounted(() => setPicture(null))

// The page, and never what somebody asked the assistant: it can stand in the address.
const PRIVATE = ["ask", "open", "redirect"]
const about = computed(() => {
  const query = Object.fromEntries(Object.entries(route.query).filter(([key]) => route.name !== "ask" && !PRIVATE.includes(key)))
  return [
    [t("الصفحة"), decodeURI(router.resolve({ path: route.path, query }).fullPath).slice(0, 300)],
    [t("الشاشة"), `${width.value} × ${height.value}`],
    [t("اللغة"), isEnglish ? "English" : "العربية"],
    [t("المظهر"), store.getCurrentTheme],
  ]
})

let cameFrom = null
watch(isOpen, async (now) => {
  if (now) cameFrom = document.activeElement
  // The keyboard goes on where it was, or at the menu button if the menu has closed.
  else setTimeout(() => (cameFrom?.isConnected && !cameFrom.closest("[inert]") ? cameFrom : document.querySelector(".v-app-bar-nav-icon"))?.focus({ preventScroll: true }), 50)
  // A new visit starts with an empty form, not with the last thank-you.
  sent.value = null
  error.value = ""
  isWritten.value = false
  if (!now) return cancel()
  try {
    const { connected, images, speech } = await fetchReportStatus()
    isConnected.value = connected
    can.value = { images, speech: speech && canDictate() }
  } catch {
    isConnected.value = null // Sending will say what is wrong.
  }
})

const submit = async () => {
  if (isSending.value || !text.value.trim() || text.value.trim().length > MAX_TEXT) return
  error.value = ""
  isSending.value = true
  try {
    // Sent once, also when the report itself needs a second try.
    if (picture.value && !picture.value.name) picture.value.name = await sendPicture(picture.value.blob, auth.token)
    mark ||= crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("")
    sent.value = await sendReport({
      mark,
      kind: kind.value,
      text: text.value.trim(),
      about: isWithPlace.value ? about.value : [],
      image: picture.value?.name,
      token: auth.token,
    })
    text.value = ""
    setPicture(null)
    if (!isOpen.value) store.notice = t("وصلت. شكرًا لك.")
  } catch (failure) {
    if (!isOpen.value) store.notice = ERRORS[failure.message] || ERRORS.not_sent
    // The server did not keep it: the next try brings it again.
    if (failure.message === "no_picture" && picture.value) picture.value.name = ""
    fail(failure)
  } finally {
    isSending.value = false
  }
}

// The form belongs to the page it was opened on. Back from the login it opens again.
watch(
  () => route.fullPath,
  async (now, before) => {
    if (route.query.open !== "tazkiya" && store.opens !== "tazkiya") {
      if (before && before.split("?")[0] !== route.path) isOpen.value = false
      return
    }
    store.opens = ""
    if (route.query.open) {
      const { open: _, ...query } = route.query
      await router.replace({ query })
    }
    isOpen.value = true
  },
  { immediate: true },
)
</script>

<style scoped>
.small {
  font-size: 0.8rem;
  color: rgba(var(--v-theme-on-surface), 0.75);
}
.picture {
  display: block;
  max-width: 160px;
  max-height: 110px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.3);
  border-radius: 4px;
}
/* Bottom left in Arabic, bottom right in English: opposite the menu. */
.tazkiya {
  position: fixed;
  bottom: 12px;
  inset-inline-end: 12px;
  z-index: 5;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.2);
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-secondary));
}
.about {
  margin-inline-start: 40px;
}
/* An address with an Arabic word in it keeps its order. */
.value {
  display: inline-block;
  unicode-bidi: isolate;
  overflow-wrap: anywhere;
}
</style>
