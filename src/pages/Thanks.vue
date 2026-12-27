<!-- A thank-you to those Rusul learned from. The list: src/assets/thanks.js -->
<template>
  <div class="page-scroll">
    <v-container class="py-6" style="max-width: 760px">
      <h1 class="text-h5 mb-2">{{ t("شكر وعرفان") }}</h1>
      <p class="text-body-1 mb-6">{{ t("تعلّمنا في رُسُل من هؤلاء الباحثين وألهمنا عملهم. شكرًا لهم.") }}</p>

      <ul class="people" dir="rtl" lang="ar">
        <li v-for="person in THANKS" :key="person.name">
          <h2 class="text-h6">{{ person.name }}</h2>
          <p class="text-body-1">{{ person.about }}</p>
          <p v-if="person.inRusul" class="text-body-2 text-medium-emphasis mt-1">في رُسُل: {{ person.inRusul }}</p>
          <div v-if="person.links.length" class="d-flex flex-wrap ga-2 mt-2">
            <v-btn
              v-for="link in person.links"
              :key="link.url"
              :href="link.url"
              target="_blank"
              rel="noopener noreferrer"
              size="small"
              variant="tonal"
              color="primary"
              append-icon="mdi-open-in-new"
              :aria-label="`${link.text}: ${person.name}`"
            >
              {{ link.text }}
            </v-btn>
          </div>
        </li>
      </ul>

      <p class="text-body-2 text-medium-emphasis mt-6">
        {{ t("لم يراجع أحد منهم رُسُل، ولا نوافق كل واحد منهم في كل ما قاله. وما كان هنا من خطأ فهو منّا.") }}
      </p>
    </v-container>
  </div>
</template>

<script setup>
import { t } from "@/i18n"
import { THANKS } from "@/assets/thanks"
</script>

<style scoped>
.people {
  list-style: none;
  padding: 0;
}
.people li {
  padding-block: 16px;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
</style>
