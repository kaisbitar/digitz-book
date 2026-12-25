<template>
  <div
    ref="barRef"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
    @click="openSuggestions"
  >
    <AppInputField
      :modelValue="tarteel"
      :fieldPlaceHolder="$vuetify.display.xs ? t('ابحث في القرآن...') : t('ابحث في القرآن الكريم...')"
      :hasError="inputHasError"
      :hasSuccess="inputHasSuccess"
      :autoFocus="autoFocus"
      lang="ar"
      :dir="tarteel || !isEnglish ? 'rtl' : 'ltr'"
      inputmode="text"
      enterkeyhint="search"
      autocomplete="off"
      autocorrect="off"
      autocapitalize="off"
      spellcheck="false"
      rounded="lg"
      variant="outlined"
      base-color="count-key-item"
      @update:modelValue="onInput"
      @clear="onClear"
      @keydown:enter="commit"
    >
      <template #append-inner-input-items>
        <v-btn
          icon="mdi-magnify"
          size="x-small"
          variant="text"
          :aria-label="t('بحث')"
          @mousedown.prevent
          @click.stop="commit"
        />
      </template>
    </AppInputField>

    <v-menu
      v-model="showMenu"
      :activator="barRef"
      location="bottom"
      offset="4"
      :open-on-click="false"
      :close-on-content-click="false"
      :width="menuWidth"
    >
      <div class="border rounded bg-surface" @mousedown.prevent>
        <v-list
          density="compact"
          class="py-0"
          style="overflow-y: auto; max-height: 280px"
        >
          <!-- The typed text names a sura or a verse. -->
          <v-list-item v-if="place" prepend-icon="mdi-book-open-outline" color="primary" @click="goToPlace(place)">
            <v-list-item-title>{{ placeTitle(place) }}</v-list-item-title>
          </v-list-item>
          <v-list-item
            v-for="(item, index) in menuSuggestions"
            :key="`${item.value}-${index}`"
            @click="pickSuggestion(item.value)"
          >
            <v-list-item-title
              class="d-flex align-center justify-space-between"
              style="white-space: normal"
            >
              <span dir="rtl" lang="ar">{{ item.label }}</span>
              <span class="text-caption text-medium-emphasis ms-3">
                {{ item.count }}
              </span>
            </v-list-item-title>
          </v-list-item>
        </v-list>
        <template v-if="!isVerseQuery">
          <v-divider />
          <v-list density="compact" class="py-0">
            <v-list-item>
              <v-checkbox
                v-model="includeTashkeel"
                :label="t('تشكيل')"
                density="compact"
                hide-details
                @click.stop
              />
            </v-list-item>
          </v-list>
        </template>
        <template v-if="isVerseQuery">
          <v-divider />
          <v-list density="compact" class="py-0">
            <v-list-item>
              <v-checkbox
                v-model="exactVerseMatch"
                :label="t('مطابقة تامة')"
                density="compact"
                hide-details
                @click.stop
              />
            </v-list-item>
          </v-list>
        </template>
      </div>
    </v-menu>

    <v-snackbar
      v-model="showLangHint"
      location="top"
      :timeout="2500"
      variant="flat"
      min-width="0"
      elevation="1"
    >
      <div class="d-flex align-center">
        <v-icon size="18" class="me-2">mdi-keyboard-outline</v-icon>
        {{ t('بدّل لوحة المفاتيح إلى العربية') }}
      </div>
    </v-snackbar>
  </div>
</template>

<script setup>
import { isEnglish, t } from "@/i18n"
import { computed, onMounted, ref, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useDataStore } from "@/stores/dataStore"
import { useTarteelStore } from "@/stores/TarteelStore"
import { isPhraseSearch, useAutoComplete } from "@/hooks/useAutoComplete"
import { placeOf } from "@/utils/looseText"
import { placeTitle } from "@/utils/suraUtils"
import { useStore } from "@/stores/appStore"
import { cleanSearch, nearestForm } from "@/utils/searchText"
import AppInputField from "@/components/App/AppInputField.vue"

defineProps({
  autoFocus: {
    type: Boolean,
    default: false,
  },
})

const router = useRouter()
const route = useRoute()
const store = useStore()
const dataStore = useDataStore()
const tarteelStore = useTarteelStore()

const {
  tarteel,
  currentWordsList,
  menuSuggestions,
  suggestions,
  includeTashkeel,
  exactVerseMatch,
  handleInputChange,
  searchNow,
  clearInput,
} = useAutoComplete(dataStore, tarteelStore)

const barRef = ref(null)
const inputHasError = ref(false)
const inputHasSuccess = ref(false)
const showLangHint = ref(false)
const isFocused = ref(false)
const suppressMenu = ref(false)
const menuWidth = ref(280)

const isVerseQuery = computed(() => isPhraseSearch(tarteel.value))

watch(exactVerseMatch, async () => {
  const raw = tarteel.value || ""
  if (!isPhraseSearch(raw)) return
  await searchNow(raw)
  showLiveResults()
})

const showMenu = computed({
  get: () =>
    isFocused.value &&
    !suppressMenu.value &&
    (menuSuggestions.value.length > 0 || isVerseQuery.value || !!place.value),
  set: (open) => {
    if (open) return
    suppressMenu.value = true
  },
})

// Digits stay, for a place such as 2:255.
const NON_ARABIC = /[^\u0600-\u06FF\u0750-\u077F\s\d:]/g

const place = computed(() => placeOf(tarteel.value, dataStore.getQuranIndex))
const goToPlace = ({ sura, verse }) => {
  suppressMenu.value = true
  tarteelStore.discardDraft()
  clearInput()
  inputHasError.value = false
  inputHasSuccess.value = false
  document.activeElement?.blur?.()
  store.setActiveSuraTab("suraText")
  // An address that only named a place gives way to it, so Back does not return here.
  const go = tarteelStore.restoring ? router.replace : router.push
  go({ name: "sura", params: { suraNumber: sura, verseIndex: verse || 1 } })
}

const onInput = async (value, keepMenuClosed = false) => {
  suppressMenu.value = keepMenuClosed
  const text = value ?? ""
  const cleaned = text.replace(NON_ARABIC, "")
  if (cleaned !== text) {
    showLangHint.value = true
    const input = barRef.value?.querySelector("input")
    if (input) input.value = cleaned
  }

  if (!cleaned.trim()) {
    tarteelStore.discardDraft()
    clearInput()
    inputHasError.value = false
    inputHasSuccess.value = false
    if (route.name === "tarteel") {
      showLiveLetter()
      showLiveResults()
    }
    return
  }

  const hasResults = await handleInputChange(cleaned)
  inputHasSuccess.value = hasResults
  // Before the text is here, nothing can be said about the word.
  inputHasError.value = !hasResults && !place.value && !!dataStore.getOneQuranFile?.length
  // Only update tarteel live while already on the tarteel page; on Home/Sura
  // keep the user in place until they pick a suggestion or submit.
  if (route.name === "tarteel") {
    showLiveLetter()
    showLiveResults()
  }
}

// A single letter shows the letters chart on the tarteel page
const showLiveLetter = () => {
  const value = tarteel.value?.trim() || ""
  tarteelStore.setLiveLetter(value.length === 1 ? value : null)
  if (value.length > 1) return
  if (route.name === "tarteel" && route.query.view) {
    router.push({ name: "tarteel" })
  }
}

const pickSuggestion = async (value) => {
  const input = barRef.value?.querySelector("input")
  if (input) input.value = value
  tarteel.value = value
  suppressMenu.value = true
  await commit()
}

const openSuggestions = () => {
  if (!(tarteel.value || "").trim()) return
  isFocused.value = true
  suppressMenu.value = false
  menuWidth.value = barRef.value?.offsetWidth || 280
}

const onFocusIn = () => {
  isFocused.value = true
  suppressMenu.value = false
  menuWidth.value = barRef.value?.offsetWidth || 280
}

// Push the current results into the store so the tarteel page renders them
const showLiveResults = (force = false) => {
  const raw = tarteel.value || ""
  const value = raw.trim()
  if (value.length <= 1) return
  // A place that is still being typed: البقرة 2, on the way to البقرة 255.
  if (!force && /[\d٠-٩]/.test(raw)) return
  if (currentWordsList.value.length === 0 && !isPhraseSearch(raw)) return

  tarteelStore.setLiveTarteel({
    inputText: raw.endsWith(" ") ? `${value} ` : value,
    results: [...currentWordsList.value],
    wordRoot: currentWordsList.value.wordRoot ?? null,
    near: currentWordsList.value.near ?? null,
  })

  const isShown = route.name === "tarteel" && route.query.view && route.query.q === value
  if (force) {
    if (!isShown) router.push({ name: "tarteel", query: { view: "list", q: value } })
    return
  }

  if (
    route.name === "tarteel" &&
    route.query.view !== "list" &&
    route.query.view !== "overview" &&
    route.query.view !== "detail"
  ) {
    router.push({ name: "tarteel", query: { view: "list", q: value } })
    return
  }
  // The address always names the word on screen, so Back finds it again.
  if (route.name === "tarteel" && !isShown) {
    router.replace({ query: { ...route.query, q: value } })
  }
}

const commit = async () => {
  suppressMenu.value = true
  isFocused.value = false
  if (place.value?.sure) return goToPlace(place.value)
  // The text is still on its way: the page waits, and searches when it is here.
  const typed = (tarteel.value || "").trim()
  if (typed.length > 1 && !dataStore.getOneQuranFile?.length) {
    router.push({ name: "tarteel", query: { view: "list", q: typed } })
    return
  }
  // «رحم»، and رحم، are رحم. What has no Arabic letter stays, to say it was not found.
  const cleaned = cleanSearch(tarteel.value)
  if (cleaned.trim()) tarteel.value = cleaned
  const raw = tarteel.value || ""
  const value = raw.trim()

  if (!value) {
    if (route.name !== "tarteel") {
      router.push({ name: "tarteel" })
    }
    return
  }

  if (value.length === 1) {
    tarteelStore.setLiveLetter(value)
    router.push({ name: "tarteel" })
    return
  }

  const hasResults = await searchNow(raw)
  inputHasSuccess.value = !!hasResults
  inputHasError.value = !hasResults
  tarteelStore.missing = hasResults ? null : { word: value, suggestions: [...suggestions.value] }
  if (!hasResults) {
    // The page says that nothing was found, instead of only a red frame here.
    tarteelStore.setLiveLetter(null)
    router.push({ name: "tarteel", query: { view: "list", q: value } })
    return
  }

  showLiveResults(true)
  tarteelStore.setLiveLetter(null)

  // A form left open at the last visit belongs to that search, not to this one.
  if (!tarteelStore.restoring) tarteelStore.wantedForm = null

  // Make the searched word the active pill in the list view
  const results = [...(currentWordsList.value || [])]
  tarteelStore.selectForm(results, nearestForm(results, value))

  tarteelStore.commitDraft()
}

// "More details" on a word: the same path as picking it in this bar.
watch(
  () => tarteelStore.searchRequest,
  (request) => {
    if (!request) return
    tarteelStore.searchRequest = null
    pickSuggestion(request.word)
  },
)

// The address decides which search is shown: a shared link, Back and Forward, or
// a tab. Its results are used if they are still stored, otherwise it runs again.
watch(
  () => [route.name, route.query.view && route.query.q, dataStore.getOneQuranFile?.length],
  async ([name, query, loaded]) => {
    const asked = String((Array.isArray(query) ? query[0] : query) || "").trim()
    const q = cleanSearch(asked).trim() || asked
    if (name !== "tarteel" || !q) return
    // "البقرة 255", asked for before the list of suras was here.
    if (/[\d٠-٩]/.test(asked)) {
      if (!loaded) return
      const named = placeOf(asked, dataStore.getQuranIndex)
      if (named?.sure) {
        tarteelStore.restoring = true
        goToPlace(named)
        tarteelStore.restoring = false
        return
      }
    }
    if (q !== query) {
      router.replace({ query: { ...route.query, q } })
      return
    }
    if ((tarteel.value || "").trim() !== q) tarteel.value = q
    const selected = tarteelStore.getSelectedTarteel
    if (selected?.results?.length && (selected.inputText || "").trim() === q) return
    if (tarteelStore.missing?.word === q) return
    if (tarteelStore.selectSearch(q) || !loaded) return
    tarteelStore.searching = true
    tarteelStore.restoring = true
    try {
      await pickSuggestion(q)
    } finally {
      tarteelStore.searching = false
      tarteelStore.restoring = false
    }
  },
  { immediate: true, flush: "post" },
)

// Leaving the search box only closes the dropdown; never force navigation on blur.
const onFocusOut = (event) => {
  if (barRef.value?.contains(event.relatedTarget)) return
  isFocused.value = false
}

const onClear = () => {
  tarteelStore.discardDraft()
  tarteelStore.setLiveLetter(null)
  clearInput()
  inputHasError.value = false
  inputHasSuccess.value = false
  if (route.name === "tarteel" && route.query.view) {
    router.push({ name: "tarteel" })
  }
}

onMounted(() => {
  tarteelStore.setLiveLetter(null)
  // On the ask page ?q= is a question, not a search.
  if (route.name !== "ask" && typeof route.query.q === "string" && route.query.q.trim()) {
    tarteel.value = route.query.q.trim()
  }
  if (!route.query.focus) return
  barRef.value?.querySelector("input")?.focus()
  router.replace({ query: {} })
})
</script>
