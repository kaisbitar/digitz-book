<template>
  <div
    ref="barRef"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
    @click="openSuggestions"
    @keydown.capture="onKeys"
    @paste.capture="onPaste"
  >
    <AppInputField
      :modelValue="tarteel"
      :fieldPlaceHolder="$vuetify.display.width < 360 ? t('ابحث') : $vuetify.display.xs ? t('ابحث في القرآن...') : t('ابحث في القرآن الكريم...')"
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
      aria-autocomplete="list"
      :aria-expanded="showMenu"
      :aria-controls="showMenu ? listId : undefined"
      :aria-activedescendant="showMenu && at >= 0 ? `${listId}-${at}` : undefined"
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
      content-class="search-list"
    >
      <div class="border rounded bg-surface" @mousedown.prevent @keydown.tab.prevent.stop="leaveList">
        <div v-if="hint" class="px-4 pt-2 text-caption text-medium-emphasis d-flex justify-space-between">
          <span>{{ hint.words }}</span><span>{{ hint.count }}</span>
        </div>
        <v-list
          :id="listId"
          role="listbox"
          :aria-label="t('اقتراحات')"
          density="compact"
          class="py-0"
          :style="{ overflowY: 'auto', maxHeight: `${listHeight}px` }"
        >
          <v-list-item
            v-for="(item, index) in options"
            :id="`${listId}-${index}`"
            :key="`${item.value}-${index}`"
            role="option"
            :aria-selected="index === at"
            :active="index === at"
            :prepend-icon="item.icon"
            :color="item.icon ? 'primary' : undefined"
            @click="pick(item)"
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
        <template v-if="!isVerseQuery && menuSuggestions.length">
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
import { computed, nextTick, onMounted, onUnmounted, ref, useId, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useDataStore } from "@/stores/dataStore"
import { useTarteelStore } from "@/stores/TarteelStore"
import { useAuthStore } from "@/stores/authStore"
import { isQuestion } from "@/utils/questions"
import { isPhraseSearch, useAutoComplete } from "@/hooks/useAutoComplete"
import { leaveNow } from "@/hooks/useWayBack"
import { noSuchPlace, placeOf } from "@/utils/looseText"
import { isPassage } from "@/utils/passages"
import { placeTitle } from "@/utils/suraUtils"
import { useStore } from "@/stores/appStore"
import { cleanSearch } from "@/utils/searchText"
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
} = useAutoComplete(dataStore)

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
// With تشكيل the words are told apart by their vowels: another search, named in the address.
let isFromAddress = false
watch(includeTashkeel, async () => {
  if (isFromAddress || route.name !== "tarteel" || !route.query.q) return
  await searchNow(tarteel.value || "")
  if (currentWordsList.value.length) await showLiveResults(true)
  tarteelStore.commitDraft()
}, { flush: "sync" })
const addressOf = (q) => ({ name: "tarteel", query: { view: "list", q, ...(includeTashkeel.value && !/\s/.test(q) && { marks: "1" }) } })

const showMenu = computed({
  get: () =>
    isFocused.value &&
    !suppressMenu.value &&
    // Over the letters chart one letter asks for its number, which the list would cover.
    !(route.name === "tarteel" && !route.query.view && (tarteel.value || "").trim().length === 1) &&
    (menuSuggestions.value.length > 0 || isVerseQuery.value || !!place.value || isAsked.value),
  set: (open) => {
    if (open) return
    suppressMenu.value = true
  },
})

// Digits stay, for a place such as 2:255 or 2-255.
const NON_ARABIC = /[^\u0600-\u06FF\u0750-\u077F\s\d:]/g
const NOT_IN_A_PLACE = /[^\u0600-\u06FF\u0750-\u077F\s\d:.\/–-]/g
const clean = (text) => {
  const isPlace = placeOf(text.replace(/[[\]()﴿﴾]/g, " "), dataStore.getQuranIndex)?.sure
  const plain = text
    // Signs that stand for whole words or for joined letters: ﷲ.
    .replace(/[\uFB50-\uFDFF\uFE70-\uFEFC]/g, (sign) => (/[\uFD3E\uFD3F]/.test(sign) ? " " : sign.normalize("NFKC")))
    // The source after a quotation, [البقرة: 153], is not a part of it.
    .replace(isPlace ? /$^/ : /(\S)\s*[[(﴿][^\])﴾[(﴿]{0,60}[\d٠-٩]+\s*[\])﴾]\s*$/, "$1")
  return plain.replace(/[\d٠-٩]/.test(plain) ? NOT_IN_A_PLACE : NON_ARABIC, "")
}

const place = computed(() => placeOf(tarteel.value, dataStore.getQuranIndex))
const goToPlace = ({ sura, verse }) => {
  suppressMenu.value = true
  tarteelStore.discardDraft()
  clearField()
  document.activeElement?.blur?.()
  leaveNow()
  store.setActiveSuraTab("suraText")
  // An address that only named a place gives way to it, so Back does not return here.
  const go = tarteelStore.restoring ? router.replace : router.push
  go({ name: "sura", params: { suraNumber: sura, verseIndex: verse || 1 } })
}

// What was typed, before the search takes its letters: it may be a question, in any language.
const auth = useAuthStore()
const rawTyped = ref("")
const isLatin = (text) => /[A-Za-z]/.test(text) && !/[\u0600-\u06FF]/.test(text)
const isAsked = computed(() => auth.isAuthenticated && isQuestion(rawTyped.value))
const onInput = async (value, keepMenuClosed = false) => {
  suppressMenu.value = keepMenuClosed
  isTypedHere = true
  const text = value ?? ""
  rawTyped.value = text
  // Latin letters may become a question for the assistant: then they stay as they are.
  if (auth.isAuthenticated && isLatin(text)) {
    showLangHint.value = !isAsked.value && text.length === 1
    inputHasError.value = false
    return (tarteel.value = text)
  }
  const cleaned = clean(text)
  if (cleaned !== text) {
    // Only for letters of another keyboard; signs around the words just go.
    showLangHint.value = /[A-Za-z\u00C0-\u052F]/.test(text)
    const input = barRef.value?.querySelector("input")
    if (input) {
      const from = clean(text.slice(0, input.selectionStart)).length
      input.value = cleaned
      input.setSelectionRange(from, from)
    }
  }

  // An emptied field is on the way to another word: what is on screen stays.
  if (!cleaned.trim()) return clearField()

  const hasResults = await handleInputChange(cleaned)
  // Another letter has come since, or another page: what was found belongs to an earlier word.
  if (hasResults === null || tarteel.value !== cleaned) return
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

// A single letter is marked in the letters chart, when the chart is on screen. Over
// results it may be the first of a word: only Enter leads to the chart.
const showLiveLetter = () => {
  const value = tarteel.value?.trim() || ""
  tarteelStore.setLiveLetter(value.length === 1 ? value : null)
}

const clearField = () => {
  clearInput()
  // Whatever is typed now is another word, with its own place in the history.
  typedAddress = null
  tarteelStore.setLiveLetter(null)
  inputHasError.value = false
  inputHasSuccess.value = false
}

// The word in the address that was written there while typing.
let typedAddress = null

const pickSuggestion = async (value) => {
  const input = barRef.value?.querySelector("input")
  if (input) input.value = value
  tarteel.value = value
  suppressMenu.value = true
  await commit()
}

const openSuggestions = (event) => {
  if (!(tarteel.value || "").trim() || event?.target.closest("button")) return
  // The click that brought the cursor would set it into the middle of the old word.
  if (event?.target.tagName === "INPUT") selectOldWord(event.target)
  oldWord = ""
  onFocusIn()
}

let oldWord = ""
// What was typed on this page is no old word, also after a look at another window.
let isTypedHere = false
watch(() => route.fullPath, () => (isTypedHere = false))
// Only while it stands there untouched: a letter that was typed since must not be selected,
// or the next one would replace it.
const selectOldWord = (input) => {
  if (oldWord && document.activeElement === input && input.value === oldWord) input.select()
}
const onFocusIn = (event) => {
  // Away from the results the word in the field belongs to an earlier search: what is
  // typed now takes its place.
  if (!isFocused.value && !isTypedHere && route.name !== "tarteel" && event?.type === "focusin" && event.target.tagName === "INPUT") {
    oldWord = event.target.value
    setTimeout(() => selectOldWord(event.target))
  }
  isFocused.value = true
  suppressMenu.value = false
  fitMenu()
}

// The list never covers the field: on a low screen the field moves up, and the list
// takes what is left under it.
const FULL = 280
const LEAST = 96
const listHeight = ref(FULL)
const fitMenu = () => {
  const bar = barRef.value
  if (!bar) return
  menuWidth.value = bar.offsetWidth || 280
  const screen = window.visualViewport?.height || window.innerHeight
  const room = () => screen - bar.getBoundingClientRect().bottom - 90
  if (room() < LEAST + 40) bar.scrollIntoView({ block: "start" })
  listHeight.value = Math.min(FULL, Math.max(LEAST, room()))
}

// What the list offers: the place that was typed, the phrase itself, then the words.
const listId = useId()
const options = computed(() => {
  const typed = (tarteel.value || "").trim()
  const found = currentWordsList.value
  const phrase = isVerseQuery.value && found.word === typed && found[0]
  const ask = isAsked.value ? [{ icon: "mdi-creation-outline", label: t("اسأل المساعد: {question}", { question: rawTyped.value.trim() }), value: "", ask: rawTyped.value.trim() }] : []
  // Words that stand in the text like this are words of the text first: ما كان محمد.
  const isInText = phrase || menuSuggestions.value.length > 0
  return [
    ...(isInText ? [] : ask),
    ...(place.value ? [{ icon: "mdi-book-open-outline", label: placeTitle(place.value), value: "", place: place.value }] : []),
    ...(phrase ? [{ icon: "mdi-magnify", label: typed, value: typed, count: phrase.verses.length }] : []),
    ...menuSuggestions.value.filter(({ value }) => !phrase || value !== typed),
    ...(isInText ? ask : []),
  ]
})
const hint = computed(() => {
  if (!menuSuggestions.value.length) return null
  if (menuSuggestions.value[0].isNear) return { words: t("كلمات قريبة"), count: t("عدد المرات") }
  return { words: "", count: isVerseQuery.value ? t("عدد الآيات") : t("عدد المرات") }
})
const askAssistant = (question) => {
  suppressMenu.value = true
  letGo()
  router.push({ name: "ask", query: { q: question } })
}
const pick = (item) => {
  if (item.ask) return askAssistant(item.ask)
  return item.place ? goToPlace(item.place) : pickSuggestion(item.value)
}

// The keyboard stays in the field, and the arrows move through the list.
const at = ref(-1)
watch(() => tarteel.value, () => (at.value = -1))
const onKeys = (event) => {
  if (event.isComposing) return
  // First to the switch under the words; without one the list closes, and the keyboard
  // goes on to the next field as everywhere.
  if (event.key === "Tab") {
    event.stopPropagation()
    const box = !event.shiftKey && showMenu.value && document.querySelector(".search-list input[type=checkbox]")
    if (!box) return (suppressMenu.value = true)
    event.preventDefault()
    return box.focus()
  }
  if (event.key === "Escape" && showMenu.value) {
    event.stopPropagation()
    suppressMenu.value = true
    return
  }
  if (event.key === "Enter" && showMenu.value && options.value[at.value]) {
    event.preventDefault()
    event.stopPropagation()
    return pick(options.value[at.value])
  }
  if (!["ArrowDown", "ArrowUp"].includes(event.key) || event.target.tagName !== "INPUT") return
  event.preventDefault()
  // The menu itself would take the keyboard away from the field.
  event.stopPropagation()
  suppressMenu.value = false
  const count = options.value.length
  if (!count) return
  at.value = event.key === "ArrowDown" ? (at.value + 1) % count : (at.value <= 0 ? count : at.value) - 1
  nextTick(() => document.getElementById(`${listId}-${at.value}`)?.scrollIntoView({ block: "nearest" }))
}

// From the switch back to the field.
const leaveList = () => {
  barRef.value?.querySelector("input")?.focus()
  suppressMenu.value = true
}

// A pasted passage is meant as it is: it is searched at once.
const onPaste = () => setTimeout(() => isPassage(tarteel.value) && commit(), 50)

// On a phone a tap beside the list is not always a click.
const onTouch = ({ target }) => {
  if (!showMenu.value || barRef.value?.contains(target) || target.closest?.(".v-overlay")) return
  suppressMenu.value = true
  letGo()
}
onMounted(() => document.addEventListener("touchstart", onTouch, { passive: true }))
onUnmounted(() => document.removeEventListener("touchstart", onTouch))
// The keyboard of a phone would stay over the results.
const letGo = () => barRef.value?.querySelector("input")?.blur()

// Push the current results into the store so the tarteel page renders them
let moving = null
const showLiveResults = async (force = false) => {
  // Enter, while the page is still on its way to the results of the typing: it is the same
  // step, and the place of the page before is kept already.
  if (force) await moving
  const raw = tarteel.value || ""
  const value = raw.trim()
  if (value.length <= 1) return
  // A place that is still being typed: البقرة 2, on the way to البقرة 255.
  if (!force && /[\d٠-٩]/.test(raw)) return
  if (currentWordsList.value.length === 0 && !isPhraseSearch(raw)) return

  const to = addressOf(value)
  const isShown = route.name === "tarteel" && route.query.view && route.query.q === value && route.query.marks === to.query.marks
  // The address always names the word on screen, so Back finds it again. A new word gets
  // its own place in the history; the letters added to it while typing do not.
  const isGrowing = !!typedAddress && typedAddress === route.query.q
  const isGoing = !isShown && (force || route.name === "tarteel")
  if (isGoing && !isGrowing) leaveNow()

  tarteelStore.setLiveTarteel({
    inputText: raw.endsWith(" ") ? `${value} ` : value,
    results: [...currentWordsList.value],
    wordRoot: currentWordsList.value.wordRoot ?? null,
    near: currentWordsList.value.near ?? null,
    marks: !!to.query.marks,
  })

  typedAddress = force ? null : value
  if (!isGoing) return
  moving = (isGrowing ? router.replace(to) : router.push(to)).catch(() => {})
  await moving
}

const formInAddress = () => String(route.query.form || "")

const commit = async () => {
  suppressMenu.value = true
  if (window.matchMedia("(hover: none)").matches) letGo()
  if (isAsked.value && isLatin(rawTyped.value)) return askAssistant(rawTyped.value.trim())
  if (place.value?.sure) return goToPlace(place.value)
  const nowhere = noSuchPlace(tarteel.value, dataStore.getQuranIndex)
  if (nowhere) {
    const asked = tarteel.value.trim()
    tarteelStore.missing = { word: asked, suggestions: [], nowhere }
    tarteelStore.setLiveLetter(null)
    return router.push({ name: "tarteel", query: { view: "list", q: asked } })
  }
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
    router.push(addressOf(value))
    return
  }

  await showLiveResults(true)
  tarteelStore.setLiveLetter(null)

  // A tab, Back or a shared link can name a form of the word. A new search opens the
  // form nearest to what was typed.
  if (tarteelStore.restoring) tarteelStore.selectForm(formInAddress())
  else if (formInAddress()) router.replace(addressOf(value))

  tarteelStore.commitDraft()
}

// "More details" on a word: the same path as picking it in this bar.
watch(
  () => tarteelStore.searchRequest,
  async (request) => {
    if (!request) return
    tarteelStore.searchRequest = null
    // The word and its form come without vowels.
    isFromAddress = true
    includeTashkeel.value = false
    isFromAddress = false
    await pickSuggestion(request.word)
    if (!request.form || route.query.q !== request.word) return
    tarteelStore.selectForm(request.form)
    router.replace({ query: { ...route.query, form: request.form } })
  },
)

// The address decides which search is shown: a shared link, Back and Forward, or
// a tab. Its results are used if they are still stored, otherwise it runs again.
watch(
  () => [route.name, route.query.view && route.query.q, dataStore.getOneQuranFile?.length, route.query.form, route.query.marks],
  async ([name, query, loaded]) => {
    const asked = String((Array.isArray(query) ? query[0] : query) || "").trim()
    const q = cleanSearch(asked).trim() || asked
    if (name !== "tarteel" || !q) {
      typedAddress = null
      return
    }
    // Written here while typing: the field is already further, and must not be set back.
    if (asked === typedAddress) return
    typedAddress = null
    if ((tarteel.value || "").trim() !== q) suppressMenu.value = true
    const marks = !!route.query.marks
    isFromAddress = true
    includeTashkeel.value = marks
    isFromAddress = false
    // "البقرة 255", asked for before the list of suras was here.
    if (/[\d٠-٩]/.test(asked)) {
      if (!loaded) return
      const named = placeOf(asked, dataStore.getQuranIndex)
      const nowhere = noSuchPlace(asked, dataStore.getQuranIndex)
      if (nowhere) {
        tarteel.value = asked
        tarteelStore.missing = { word: asked, suggestions: [], nowhere }
        return
      }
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
    if (selected?.results?.length && (selected.inputText || "").trim() === q && !!selected.marks === marks) return tarteelStore.selectForm(formInAddress())
    if (tarteelStore.missing?.word === q) return
    if (tarteelStore.selectSearch(q, formInAddress(), marks) || !loaded) return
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
  if (barRef.value?.contains(event.relatedTarget) || event.relatedTarget?.closest?.(".search-list")) return
  isFocused.value = false
}

const onClear = () => {
  clearField()
  barRef.value?.querySelector("input")?.focus()
}

onMounted(() => {
  // Vuetify puts the role on the frame of a field, where no screen reader looks for it.
  barRef.value?.querySelector("input")?.setAttribute("role", "combobox")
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
