<template>
  <div class="home">
    <div class="lang">
      <LanguageSwitch />
      <AccountMenu />
    </div>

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
        <v-textarea
          v-if="mode === 'ask'"
          v-model="question"
          :placeholder="t('كيف ورد مفهوم الحمد في القرآن؟')"
          :aria-label="t('اكتب سؤالك...')"
          variant="outlined"
          rows="2"
          auto-grow
          :dir="question ? 'auto' : undefined"
          hide-details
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
        <template v-if="mode === 'ask'">
          {{ t("اسأل بلغتك. يجيبك مساعد يعمل بالذكاء الاصطناعي.") }}
        </template>
        <v-btn
          v-else-if="looksLikeQuestion"
          variant="tonal"
          size="small"
          prepend-icon="mdi-creation-outline"
          @click="switchToAsk"
        >
          {{ t("يبدو سؤالًا: اسأل المساعد") }}
        </v-btn>
        <template v-else>
          {{ t("ابحث عن كلمة أو جذر أو عبارة من الآيات.") }}
        </template>
      </div>

      <div class="tools">
        <router-link v-for="tool in tools" :key="tool.route" :to="tool.route" class="tool">
          <v-icon color="primary">{{ tool.icon }}</v-icon>
          <span class="tool-name">{{ tool.text }}</span>
          <span class="tool-about">{{ tool.about }}</span>
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue"
import { useRouter } from "vue-router"
import { t } from "@/i18n"
import SearchBar from "@/components/SearchBar.vue"
import AccountMenu from "@/components/Auth/AccountMenu.vue"
import LanguageSwitch from "@/components/App/LanguageSwitch.vue"

const router = useRouter()
const mode = ref("search")
const question = ref("")
const typed = ref("")
const looksLikeQuestion = ref(false)

const QUESTION = /^(كيف|ما|ماذا|لماذا|هل|متى|من هو|أين|اين) \S|[؟?]/

const onTyped = (event) => {
  typed.value = String(event.target.value || "")
  looksLikeQuestion.value = QUESTION.test(typed.value.trim())
}

const switchToAsk = () => {
  question.value = typed.value.trim()
  looksLikeQuestion.value = false
  mode.value = "ask"
}

const submit = () => {
  const q = question.value.trim()
  if (q) router.push({ name: "ask", query: { q } })
}

const tools = [
  { route: "/sura", icon: "mdi-book-open-outline", text: t("السور"), about: t("اقرأ النص وسياقاته") },
  { route: "/tarteel", icon: "mdi-database-search-outline", text: t("ترتيل"), about: t("تتبّع الكلمة وجذرها") },
  { route: "/tafsiri", icon: "mdi-account-outline", text: t("تدبري"), about: t("ملاحظاتك الخاصة") },
  { route: "/sessions", icon: "mdi-bookmark-multiple-outline", text: t("الجلسات"), about: t("احفظ دراستك وعد إليها") },
  { route: "/word-value", icon: "mdi-numeric", text: t("قيمة الكلمات"), about: t("القيمة العددية") },
  { route: "/sura-analysis", icon: "mdi-chart-box-outline", text: t("تحليل السورة"), about: t("أرقام السورة") },
  { route: "/quran-sound", icon: "mdi-music-note", text: t("صوت القرآن"), about: t("القيم كأصوات") },
  { route: "/duality", icon: "mdi-chart-timeline-variant", text: t("الثنائية"), about: t("أنماط الحروف") },
]
</script>

<style scoped>
.home {
  height: 100%;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding: 16px;
}
.lang {
  display: flex;
  align-items: center;
  justify-content: flex-end;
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
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 10px;
}
.tool {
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
.tool:hover,
.tool:focus-visible {
  background: rgb(var(--v-theme-active-row));
}
.tool-name {
  font-weight: 700;
}
.tool-about {
  font-size: 0.75rem;
  opacity: 0.65;
}
</style>
