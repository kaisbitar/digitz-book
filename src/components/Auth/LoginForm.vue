<template>
  <div class="page-scroll">
  <v-container max-width="460">
    <v-card class="pa-4 mt-4" variant="outlined">
      <h1 class="text-h5 mb-2">{{ t("تسجيل الدخول") }}</h1>
      <p class="text-body-2 text-medium-emphasis mb-4">
        {{ t("القراءة والبحث مفتوحان للجميع. المساعد وحفظ الجلسات والملاحظات لفريق رُسُل وحده الآن.") }}
      </p>
      <v-form @submit.prevent="submit">
        <v-text-field
          v-model="email"
          :label="t('البريد الإلكتروني')"
          type="email"
          autocomplete="username"
          dir="ltr"
          variant="outlined"
          required
        />
        <v-text-field
          v-model="password"
          :label="t('كلمة المرور')"
          type="password"
          autocomplete="current-password"
          dir="ltr"
          variant="outlined"
          required
        />
        <v-alert v-if="error" type="error" variant="tonal" density="compact" class="mb-4">
          {{ ERRORS[error] || ERRORS.unreachable }}
        </v-alert>
        <v-btn type="submit" color="primary" block :loading="loading" :disabled="!email || !password">
          {{ t("تسجيل الدخول") }}
        </v-btn>
      </v-form>
    </v-card>
  </v-container>
  </div>
</template>

<script setup>
import { ref } from "vue"
import { useRoute, useRouter } from "vue-router"
import { t } from "@/i18n"
import { useStore } from "@/stores/appStore"
import { useAuthStore } from "@/stores/authStore"

const ERRORS = {
  wrong_login: t("البريد الإلكتروني أو كلمة المرور غير صحيحة."),
  too_many_attempts: t("محاولات كثيرة. حاول بعد ربع ساعة."),
  no_accounts: t("لا توجد حسابات على الخادم بعد."),
  unreachable: t("تعذّر الوصول إلى الخادم. تحقّق من اتصالك."),
}

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const email = ref("")
const password = ref("")
const error = ref("")
const store = useStore()
const loading = ref(false)

const submit = async () => {
  if (loading.value) return
  error.value = ""
  loading.value = true
  try {
    await auth.signIn(email.value, password.value)
  } catch (failure) {
    error.value = failure.message
    return
  } finally {
    loading.value = false
  }
  // Only a page of this app.
  const back = String(route.query.redirect || "")
  // Where the reader came from: back to it, as they left it.
  const { open = "", ...query } = router.resolve(/^\/(?!\/)/.test(back) ? back : "/").query
  const before = back && router.resolve({ path: back.split("?")[0], query }).fullPath
  if (before && window.history.state?.back === before) {
    store.opens = open
    return router.back()
  }
  await router.replace(/^\/(?!\/)/.test(back) ? back : { name: "home" })
}
</script>
