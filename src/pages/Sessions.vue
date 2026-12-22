<!-- Study sessions: start, reopen, rename, delete and search by title. -->
<template>
  <div class="sessions-page overflow-y-auto h-100">
    <v-container style="max-width: 760px">
      <h1 class="text-h5 mb-1">{{ t("الجلسات") }}</h1>
      <p class="text-body-2 text-medium-emphasis mb-4">
        {{ t("تحفظ الجلسة ما بحثت عنه وما فتحته ومحادثتك مع المساعد وموضعك. تُحفظ في هذا المتصفح وحده.") }}
      </p>

      <v-alert v-if="store.saveFailed" type="warning" variant="tonal" class="mb-4">
        {{ t("تعذّر الحفظ في هذا المتصفح. قد تكون مساحته ممتلئة.") }}
      </v-alert>

      <form class="d-flex ga-2 mb-4" @submit.prevent="start">
        <v-text-field
          v-model="newTitle"
          :label="t('عنوان جلسة جديدة')"
          :dir="newTitle ? 'auto' : undefined"
          maxlength="80"
          density="comfortable"
          variant="outlined"
          hide-details
        />
        <v-btn type="submit" color="primary" size="large" prepend-icon="mdi-play">
          {{ t("ابدأ") }}
        </v-btn>
      </form>

      <v-text-field
        v-if="store.sessions.length > 3"
        v-model="query"
        :label="t('ابحث في العناوين')"
        :dir="query ? 'auto' : undefined"
        prepend-inner-icon="mdi-magnify"
        density="compact"
        variant="outlined"
        clearable
        hide-details
        class="mb-4"
      />

      <p v-if="!shown.length" class="text-medium-emphasis">
        {{ store.sessions.length ? t("لا توجد جلسة بهذا العنوان.") : t("لا توجد جلسات بعد.") }}
      </p>

      <v-card v-for="session in shown" :key="session.id" variant="outlined" class="mb-3 session">
        <v-card-item>
          <v-card-title class="text-wrap" dir="auto">{{ session.title }}</v-card-title>
          <v-card-subtitle>
            {{ formatDate(session.updatedAt) }}
            <v-chip v-if="session.id === store.activeId" size="x-small" color="primary" class="ms-2">
              {{ t("مفتوحة الآن") }}
            </v-chip>
          </v-card-subtitle>
        </v-card-item>
        <v-card-text class="text-body-2 pb-1">
          <div v-if="session.searches.length" dir="auto">
            {{ t("بحثتَ عن:") }}
            <span class="arabic">{{ session.searches.slice(0, 6).map((s) => s.word).join(comma) }}</span>
          </div>
          <div v-if="session.opened.length">
            {{ t("فتحتَ:") }}
            {{ session.opened.slice(0, 6).map((o) => `${o.sura}:${o.verse}`).join(comma) }}
          </div>
          <div v-if="questions(session)">
            {{ t("أسئلة للمساعد: {n}", { n: questions(session) }) }}
          </div>
        </v-card-text>
        <v-card-actions class="flex-wrap">
          <v-btn
            v-if="session.id === store.activeId"
            prepend-icon="mdi-pause"
            @click="store.pause()"
          >
            {{ t("أوقفها مؤقتًا") }}
          </v-btn>
          <v-btn color="primary" variant="tonal" prepend-icon="mdi-book-open-outline" @click="reopen(session.id)">
            {{ t("تابع") }}
          </v-btn>
          <v-spacer />
          <v-btn
            icon="mdi-pencil-outline"
            size="small"
            :aria-label="t('غيّر العنوان')"
            @click="editing = { id: session.id, title: session.title }"
          />
          <v-btn
            icon="mdi-delete-outline"
            size="small"
            :aria-label="t('احذف')"
            @click="deleting = session"
          />
        </v-card-actions>
      </v-card>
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
      <v-card v-if="deleting" :title="t('حذف الجلسة؟')">
        <v-card-text dir="auto">
          {{ t("ستُحذف «{title}» نهائيًّا من هذا المتصفح.", { title: deleting.title }) }}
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
import { computed, ref } from "vue"
import { useRouter } from "vue-router"
import { comma, locale, t } from "@/i18n"
import { useStore } from "@/stores/appStore"
import { useSessionStore } from "@/stores/sessionStore"
import { useTarteelStore } from "@/stores/TarteelStore"

const router = useRouter()
const app = useStore()
const store = useSessionStore()
const tarteel = useTarteelStore()

const newTitle = ref("")
const query = ref("")
const editing = ref(null)
const deleting = ref(null)

// Titles are found with or without vowel marks and hamza.
const plain = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")

const shown = computed(() =>
  store.newestFirst.filter((s) => plain(s.title).includes(plain(query.value))),
)

const formatDate = (time) =>
  new Date(time).toLocaleString(locale === "en" ? "en-GB" : "ar", {
    dateStyle: "medium",
    timeStyle: "short",
  })

const questions = (session) => session.chat.filter((m) => m.role === "user").length

const start = async () => {
  await store.start(newTitle.value)
  newTitle.value = ""
  router.push({ name: "home" })
}

// Back to where the reader stopped.
const reopen = async (id) => {
  const session = await store.open(id)
  const place = session?.place
  if (!place) return router.push({ name: "home" })
  if (place.tab) app.setActiveSuraTab(place.tab)
  // The search page rebuilds its results from the word.
  if (place.name === "tarteel" && place.search) {
    await router.push({ name: "tarteel" })
    tarteel.requestSearch(place.search)
    return
  }
  await router.push(place.path)
}

const saveTitle = async () => {
  await store.rename(editing.value.id, editing.value.title)
  editing.value = null
}

const remove = async () => {
  await store.remove(deleting.value.id)
  deleting.value = null
}
</script>
