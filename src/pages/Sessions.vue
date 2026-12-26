<!-- Study sessions: start, reopen, rename, delete and search by title. -->
<template>
  <div class="sessions-page overflow-y-auto">
    <v-container style="max-width: 760px">
      <div class="d-flex flex-wrap align-center ga-2 mb-1">
        <h1 class="text-h5">{{ t("الجلسات") }}</h1>
        <v-spacer />
        <v-btn color="primary" variant="tonal" prepend-icon="mdi-plus" :disabled="!store.enabled" @click="startNew">
          {{ t("جلسة جديدة") }}
        </v-btn>
      </div>
      <p class="text-body-2 text-medium-emphasis mb-2">
        {{ t("تبدأ الجلسة وحدها حين تبحث أو تفتح سورة أو تسأل، وتنتهي بعد 30 دقيقة دون نشاط.") }}
        <template v-if="auth.isAuthenticated">{{ t("تُحفظ في هذا المتصفح وحده.") }}</template>
      </p>
      <LoginNotice v-if="!auth.isAuthenticated" class="mb-2">
        {{ t("لا يُحفظ شيء الآن: تبقى جلستك حتى تغلق الصفحة. سجّل الدخول لحفظها.") }}
      </LoginNotice>
      <v-switch
        v-else
        :model-value="store.enabled"
        :label="t('احفظ جلساتي')"
        color="primary"
        density="compact"
        hide-details
        class="mb-2"
        @update:model-value="store.setEnabled($event)"
      />

      <v-alert v-if="store.saveFailed" type="warning" variant="tonal" class="mb-4">
        {{ t("تعذّر الحفظ في هذا المتصفح. قد تكون مساحته ممتلئة.") }}
      </v-alert>

      <v-tabs v-model="view" color="primary" density="compact" class="mb-4">
        <v-tab value="list">{{ t("كل الجلسات") }}</v-tab>
        <v-tab value="overview">{{ t("نظرة عامة") }}</v-tab>
      </v-tabs>

      <SessionsOverview v-if="view === 'overview'" />

      <template v-else>
      <v-text-field
        v-if="store.sessions.length > 3"
        v-model="query"
        :label="t('ابحث في الجلسات')"
        :dir="query ? 'auto' : undefined"
        prepend-inner-icon="mdi-magnify"
        density="compact"
        variant="outlined"
        clearable
        hide-details
        class="mb-4"
      />

      <p v-if="!shown.length" class="text-medium-emphasis">
        {{ store.sessions.length ? t("لا توجد جلسة تطابق بحثك.") : t("لا توجد جلسات بعد.") }}
      </p>

      <v-card v-for="session in shown" :key="session.id" variant="outlined" class="mb-3 session">
        <v-card-item>
          <v-card-title class="text-wrap" dir="auto">{{ sessionTitle(session) }}</v-card-title>
          <v-card-subtitle class="text-wrap">
            {{ dateTime(session.spans[0][0]) }} · {{ duration(activeTime(session) || 1) }}
            <v-chip v-if="session.id === store.activeId" size="x-small" color="primary" variant="flat" class="ms-2">
              {{ t("مفتوحة الآن") }}
            </v-chip>
          </v-card-subtitle>
        </v-card-item>
        <v-card-text class="text-body-2 pb-1">
          <div v-if="session.searches.length" dir="auto">
            {{ t("بحثتَ عن:") }}
            <span class="arabic">{{ some(session.searches.map((s) => s.word)) }}</span>
          </div>
          <div v-if="session.opened.length">
            {{ t("فتحتَ:") }}
            <bdi>{{ suraNames(session) }}</bdi>
          </div>
          <div v-if="questions(session)">
            {{ t("أسئلة للمساعد: {n}", { n: questions(session) }) }}
          </div>
        </v-card-text>
        <v-card-actions class="flex-wrap">
          <v-btn
            v-if="session.id === store.activeId"
            prepend-icon="mdi-stop"
            @click="store.end()"
          >
            {{ t("أنهِ الجلسة") }}
          </v-btn>
          <v-btn color="primary" variant="tonal" prepend-icon="mdi-book-open-outline" @click="resume(session.id)">
            {{ t("تابع") }}
          </v-btn>
          <v-spacer />
          <v-btn
            icon="mdi-pencil-outline"
            size="small"
            :aria-label="t('غيّر العنوان')"
            @click="editing = { id: session.id, title: sessionTitle(session) }"
          />
          <v-btn
            icon="mdi-delete-outline"
            size="small"
            :aria-label="t('احذف')"
            @click="deleting = session"
          />
        </v-card-actions>
      </v-card>

      <v-btn v-if="found.length > shown.length" variant="text" block @click="limit += PAGE">
        {{ t("عرض المزيد") }}
      </v-btn>
      <v-btn
        v-if="store.sessions.length"
        variant="text"
        color="error"
        size="small"
        class="mt-4"
        prepend-icon="mdi-delete-outline"
        @click="deleting = 'all'"
      >
        {{ t("احذف كل الجلسات") }}
      </v-btn>
      </template>
    </v-container>

    <v-dialog :model-value="!!editing" max-width="420" @update:model-value="editing = null">
      <v-card v-if="editing" :title="t('غيّر العنوان')">
        <form @submit.prevent="saveTitle">
          <v-card-text>
            <v-text-field
              v-model="editing.title"
              :aria-label="t('غيّر العنوان')"
              maxlength="80"
              variant="outlined"
              dir="auto"
              autofocus
              hide-details
            />
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn @click="editing = null">{{ t("إلغاء") }}</v-btn>
            <v-btn type="submit" color="primary">{{ t("احفظ") }}</v-btn>
          </v-card-actions>
        </form>
      </v-card>
    </v-dialog>

    <v-dialog :model-value="!!deleting" max-width="420" @update:model-value="deleting = null">
      <v-card v-if="deleting" :title="deleting === 'all' ? t('حذف كل الجلسات؟') : t('حذف الجلسة؟')">
        <v-card-text dir="auto">
          {{
            deleting === "all"
              ? t("ستُحذف كل جلساتك ({n}) نهائيًّا من هذا المتصفح.", { n: number(store.sessions.length) })
              : t("ستُحذف «{title}» نهائيًّا من هذا المتصفح.", { title: sessionTitle(deleting) })
          }}
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="deleting = null">{{ t("إلغاء") }}</v-btn>
          <v-btn color="error" variant="tonal" @click="remove">{{ t("احذف") }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import { holds } from "@/utils/looseText"
import { suraTitle } from "@/utils/suraUtils"
import { computed, ref, watch } from "vue"
import { useRouter } from "vue-router"
import LoginNotice from "@/components/Auth/LoginNotice.vue"
import SessionsOverview from "@/components/Sessions/SessionsOverview.vue"
import { useReturn } from "@/hooks/useWayBack"
import { comma, t } from "@/i18n"
import { dateTime, duration, number } from "@/sessions/format"
import { activeTime } from "@/sessions/rules.mjs"
import { useSessionTabs } from "@/sessions/useSessionTabs"
import { useAuthStore } from "@/stores/authStore"
import { sessionTitle, useSessionStore } from "@/stores/sessionStore"

const PAGE = 20

const router = useRouter()
const auth = useAuthStore()
const store = useSessionStore()
const { resume } = useSessionTabs()

const view = ref("list")
const query = ref("")
const limit = ref(PAGE)
const editing = ref(null)
// A session, or "all".
const deleting = ref(null)
useReturn("sessions", { page: "sessions", scroll: [".sessions-page"], state: { view, query, limit } })
watch(query, () => (limit.value = PAGE))

const MOST = 8
const some = (names) =>
  names.slice(0, MOST).join(comma) + (names.length > MOST ? ` ${t("و{n} أخرى", { n: names.length - MOST })}` : "")
const suraNames = (session) => some([...new Set(session.opened.map((o) => o.name || o.sura))])

const found = computed(() => {
  const typed = (query.value || "").trim().toLowerCase()
  const isWanted = holds(typed)
  // A title can be in English too, which `holds` does not read.
  const latin = /[a-z0-9]/.test(typed)
  return store.newestFirst.filter((s) => {
    const text = [sessionTitle(s), ...s.searches.map((i) => i.word), ...s.opened.map((o) => o.name && suraTitle(o.name)), ...s.chat.filter((m) => m.role === "user").map((m) => m.content)].join(" ")
    return latin ? text.toLowerCase().includes(typed) : isWanted(text)
  })
})
const shown = computed(() => found.value.slice(0, limit.value))

const questions = (session) => session.chat.filter((m) => m.role === "user").length

// The next search or sura starts it.
const startNew = async () => {
  await store.end()
  router.push({ name: "home" })
}

const saveTitle = async () => {
  await store.rename(editing.value.id, editing.value.title)
  editing.value = null
}

const remove = async () => {
  if (deleting.value === "all") await store.removeAll()
  else await store.remove(deleting.value.id)
  deleting.value = null
}
</script>

<style scoped>
/* The window never scrolls (App.vue), so this page scrolls inside itself.
   dvh, not vh: on a phone 100vh reaches behind the browser toolbar. */
.sessions-page {
  height: calc(100vh - var(--v-layout-top));
  height: calc(100dvh - var(--v-layout-top));
}
</style>
