<template>
  <v-btn
    v-if="!auth.isAuthenticated"
    icon="mdi-login"
    variant="text"
    size="small"
    :aria-label="t('تسجيل الدخول')"
    :title="t('تسجيل الدخول')"
    :to="{ name: 'Login', query: { redirect: route.fullPath } }"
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
      <v-list-item prepend-icon="mdi-logout" :title="t('تسجيل الخروج')" @click="auth.signOut()" />
    </v-list>
  </v-menu>
</template>

<script setup>
import { useRoute } from "vue-router"
import { t } from "@/i18n"
import { useAuthStore } from "@/stores/authStore"

const auth = useAuthStore()
const route = useRoute()
</script>
