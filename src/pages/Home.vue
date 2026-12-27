<template>
  <div class="home page-scroll">
    <div class="content">
      <div class="brand">{{ t("رُسُلْ") }}</div>
      <h1 class="title">{{ t("كيف تريد أن تتفاعل مع القرآن اليوم؟") }}</h1>

      <v-btn-toggle
        v-model="mode"
        mandatory
        density="comfortable"
        variant="outlined"
        color="primary"
        rounded="pill"
        divided
        class="mb-3"
      >
        <v-btn value="search" prepend-icon="mdi-magnify">{{ t("ابحث") }}</v-btn>
        <v-btn value="ask" prepend-icon="mdi-creation-outline">{{ t("اسأل") }}</v-btn>
      </v-btn-toggle>

      <div class="box">
        <div v-show="mode === 'search'" @input="onTyped">
          <SearchBar :autoFocus="false" />
        </div>
        <LoginNotice v-if="mode === 'ask' && !auth.isAuthenticated">
          {{ t("المساعد متاح بعد تسجيل الدخول.") }}
        </LoginNotice>
        <v-textarea
          v-if="mode === 'ask' && auth.isAuthenticated"
          v-model="question"
          :placeholder="t('كيف ورد مفهوم الحمد في القرآن؟')"
          :aria-label="t('اكتب سؤالك...')"
          variant="outlined"
          rows="2"
          auto-grow
          max-rows="8"
          :counter="question.length > MAX_QUESTION * 0.8 ? MAX_QUESTION : false"
          :error-messages="question.length > MAX_QUESTION ? t('السؤال أطول من المسموح.') : ''"
          :dir="question ? 'auto' : undefined"
          :hide-details="question.length <= MAX_QUESTION * 0.8"
          autofocus
          @keydown.enter.exact.prevent="submit"
        >
          <template #append-inner>
            <v-btn
              icon="mdi-send"
              size="small"
              variant="text"
              :aria-label="t('إرسال')"
              @click="submit"
            />
          </template>
        </v-textarea>
      </div>

      <div class="hint text-body-2 text-medium-emphasis">
        <template v-if="mode === 'ask' && !auth.isAuthenticated" />
        <template v-else-if="mode === 'ask'">
          {{ t("اسأل بلغتك. يجيبك مساعد يعمل بالذكاء الاصطناعي.") }}
        </template>
        <template v-else>
          {{ t("ابحث عن كلمة أو جذر أو عبارة من الآيات.") }}
        </template>
      </div>

      <v-btn
        v-if="lastRead"
        class="mb-5"
        variant="tonal"
        color="primary"
        rounded="pill"
        prepend-icon="mdi-bookmark-outline"
        :to="lastRead.to"
      >
        {{ t("تابع القراءة: {place}", { place: lastRead.title }) }}
      </v-btn>

      <!-- The words of the open session have their tabs on the other pages. -->
      <v-btn v-if="lastWord" class="mb-5 ms-2" variant="text" rounded="pill" prepend-icon="mdi-magnify" @click="showTab(lastWord.key)">
        {{ t("عد إلى {word}", { word: lastWord.word }) }}
      </v-btn>

      <div class="tools">
        <router-link v-for="tool in tools" :key="tool.route" :to="tool.route" class="tool">
          <v-icon color="primary">{{ tool.icon }}</v-icon>
          <span class="tool-name">{{ tool.text }}</span>
          <span class="tool-about">{{ tool.about }}</span>
        </router-link>
      </div>
      <details class="more" :open="isMoreOpen" @toggle="isMoreOpen = $event.target.open">
        <summary>{{ t("أدوات الأرقام والأصوات") }}</summary>
        <div class="tools">
          <router-link v-for="tool in numberTools" :key="tool.route" :to="tool.route" class="tool">
            <v-icon color="primary">{{ tool.icon }}</v-icon>
            <span class="tool-name">{{ tool.text }}</span>
            <span class="tool-about">{{ tool.about }}</span>
          </router-link>
        </div>
      </details>
      <router-link to="/thanks" class="thanks">{{ t("شكر وعرفان") }}</router-link>
    </div>
    <v-btn v-if="smAndDown" class="align-self-end mt-6" size="small" rounded="pill" variant="outlined" color="secondary" prepend-icon="mdi-sprout-outline" @click="isTazkiyaOpen = true">
      {{ t("تزكية") }}
    </v-btn>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue"
import { useRouter } from "vue-router"
import { useDisplay } from "vuetify"
import { isTazkiyaOpen } from "@/hooks/useTazkiya"
import { useReturn } from "@/hooks/useWayBack"
import { t } from "@/i18n"
import { useStore } from "@/stores/appStore"
import { useAuthStore } from "@/stores/authStore"
import { useSessionStore } from "@/stores/sessionStore"
import { useSessionTabs } from "@/sessions/useSessionTabs"
import LoginNotice from "@/components/Auth/LoginNotice.vue"
import { MAX_QUESTION } from "@/utils/questions"
import { placeTitle } from "@/utils/suraUtils"
import SearchBar from "@/components/SearchBar.vue"

const router = useRouter()
const store = useStore()
const { smAndDown } = useDisplay()
const auth = useAuthStore()
// Where the reader stopped, once they have read somewhere.
const lastRead = computed(() => {
  const { sura, name, verse } = store.getLastRead || {}
  if (!sura || !name) return null
  return {
    title: placeTitle({ name, verse }),
    to: { name: "sura", params: { suraNumber: sura, verseIndex: verse } },
  }
})

const sessions = useSessionStore()
const { show: showTab } = useSessionTabs()
const lastWord = computed(() => sessions.tabs.filter(({ kind }) => kind === "search").sort((a, b) => b.at - a.at)[0])

const mode = ref("search")
const question = ref("")
const typed = ref("")

const isMoreOpen = ref(false)
useReturn("home", { page: "home", state: { mode, question, isMoreOpen } })

const onTyped = (event) => (typed.value = String(event.target.value || ""))
// What was typed comes along to the question.
watch(mode, (now) => {
  if (now === "ask" && !question.value) question.value = typed.value.trim()
})

const submit = () => {
  const q = question.value.trim()
  if (q && q.length <= MAX_QUESTION) router.push({ name: "ask", query: { q } })
}

const tools = [
  { route: "/sura", icon: "mdi-book-open-outline", text: t("السور"), about: t("اقرأ النص وسياقاته") },
  { route: "/tarteel", icon: "mdi-database-search-outline", text: t("ترتيل"), about: t("تتبّع الكلمة وجذرها") },
  { route: "/bawabat", icon: "mdi-door-open", text: t("بوابات"), about: t("أسماء تقترن في آخر الآيات") },
  { route: "/tafsiri", icon: "mdi-account-outline", text: t("تدبري"), about: t("ملاحظاتك الخاصة") },
  { route: "/sessions", icon: "mdi-bookmark-multiple-outline", text: t("الجلسات"), about: t("احفظ دراستك وعد إليها") },
]
const numberTools = [
  { route: "/word-value", icon: "mdi-numeric", text: t("قيمة الكلمات"), about: t("القيمة العددية") },
  { route: "/sura-analysis", icon: "mdi-chart-box-outline", text: t("تحليل السورة"), about: t("أرقام السورة") },
  { route: "/quran-sound", icon: "mdi-music-note", text: t("صوت القرآن"), about: t("القيم كأصوات") },
  { route: "/duality", icon: "mdi-chart-timeline-variant", text: t("الثنائية"), about: t("أنماط الحروف") },
]
</script>

<style scoped>
.thanks {
  display: inline-block;
  margin-top: 12px;
  padding: 8px;
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.home {
  display: flex;
  flex-direction: column;
  padding: 16px 16px 56px;
}
.content {
  width: 100%;
  max-width: 760px;
  margin: auto;
  text-align: center;
}
.brand {
  font-size: 1.1rem;
  opacity: 0.6;
}
.title {
  font-size: clamp(1.4rem, 4vw, 2rem);
  margin: 8px 0 24px;
}
.box {
  max-width: 620px;
  margin: 0 auto;
  text-align: start;
}
.hint {
  min-height: 36px;
  margin: 8px 0 28px;
}
.tools {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}
.tool {
  flex: 0 1 calc(33.3% - 7px);
  min-width: 125px;
  max-width: 200px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 16px 8px;
  border: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  border-radius: 8px;
  color: inherit;
  text-decoration: none;
}
@media (max-width: 600px) {
  .tool {
    flex-basis: calc(50% - 5px);
    max-width: none;
  }
}
.tool:hover,
.tool:focus-visible {
  background: rgb(var(--v-theme-active-row));
}
.more {
  margin-top: 20px;
}
.more summary {
  width: fit-content;
  margin: 0 auto 12px;
  padding: 8px 12px;
  cursor: pointer;
  opacity: 0.75;
}
.tool-name {
  font-weight: 700;
}
.tool-about {
  font-size: 0.75rem;
  opacity: 0.65;
}
</style>
