<!-- Login, or the account: a button in the header, or lines in the menu (`asList`). -->
<template>
  <template v-if="asList">
    <v-list-item v-if="!auth.isAuthenticated" prepend-icon="mdi-login" :title="t('تسجيل الدخول')" :to="login" />
    <template v-else>
      <v-list-item prepend-icon="mdi-account-circle">
        <bdi class="text-body-2">{{ auth.email }}</bdi>
      </v-list-item>
      <v-list-item prepend-icon="mdi-logout" :title="t('تسجيل الخروج')" @click="leave" />
    </template>
  </template>
  <v-btn
    v-else-if="!auth.isAuthenticated"
    icon="mdi-login"
    variant="text"
    size="small"
    :aria-label="t('تسجيل الدخول')"
    :title="t('تسجيل الدخول')"
    :to="login"
  />
  <v-menu v-else location="bottom end">
    <template #activator="{ props: activator }">
      <v-btn
        v-bind="activator"
        icon="mdi-account-circle"
        variant="text"
        size="small"
        color="primary"
        :aria-label="t('حسابك')"
      />
    </template>
    <v-list>
      <v-list-item prepend-icon="mdi-account-circle">
        <bdi>{{ auth.email }}</bdi>
      </v-list-item>
      <v-divider />
      <v-list-item prepend-icon="mdi-logout" :title="t('تسجيل الخروج')" @click="leave" />
    </v-list>
  </v-menu>
</template>

<script setup>
import { computed } from "vue"
import { useRoute, useRouter } from "vue-router"
import { t } from "@/i18n"
import { forgetPlaces } from "@/hooks/useWayBack"
import { useStore } from "@/stores/appStore"
import { useAuthStore } from "@/stores/authStore"
import { useTarteelStore } from "@/stores/TarteelStore"

defineProps({ asList: { type: Boolean, default: false } })

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const store = useStore()
const tarteel = useTarteelStore()
const leave = () => {
  auth.signOut()
  // The next one at this computer need not see what was looked for and read. The sessions
  // of the account keep it.
  tarteel.forgetAll()
  store.setLastRead(null)
  if (store.getTarget) store.getTarget.tarteel = ""
  forgetPlaces()
  if (route.name === "tarteel") router.replace({ name: "tarteel" })
  store.notice = t("سُجّل خروجك. ملاحظاتك محفوظة في هذا المتصفح.")
}
const login = computed(() => ({ name: "Login", query: { redirect: route.fullPath } }))
</script>
