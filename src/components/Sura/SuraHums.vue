<template>
  <div
    class="hums-stage sura-board-overflow"
    :class="{ 'hums-fullscreen v-theme--dark': isFullscreen }"
  >
    <div class="hums-plate">
      <canvas ref="plateRef" />
      <v-btn
        v-if="isFullscreen"
        class="hums-exit"
        icon="mdi-fullscreen-exit"
        variant="tonal"
        size="small"
        :aria-label="t('إنهاء ملء الشاشة')"
        @click="toggleFullscreen"
      />
      <!-- The word sits on the plate, not below it, so the sand gets the whole
           height. The panel is translucent, so the figure glows through it. -->
      <div class="hums-word text-center px-2">
        <!-- Word mode: the whole verse, with the sounding word lifted out of it.
             Verse mode: the verse alone, as one tone. Letter mode: the word
             alone, since the letters are the point there. -->
        <div
          v-if="mode === 'words'"
          class="text-h6 hums-verse d-flex flex-wrap justify-center"
        >
          <span
            v-for="(part, index) in verseWords"
            :key="index"
            class="px-1"
            :class="{ 'hums-active': index === currentWord?.wordIndex }"
            :ref="(element) => index === currentWord?.wordIndex && (activePart = element)"
            >{{ part }}</span
          >
        </div>
        <div v-else class="text-h5">{{ currentWord?.text || "—" }}</div>
        <div
          v-if="mode === 'letters'"
          dir="rtl" class="hums-notes d-flex justify-center flex-wrap ga-1 mt-1"
        >
          <v-chip
            v-for="(note, index) in currentNotes"
            :key="index"
            size="small"
            :variant="index === activeNote ? 'flat' : 'tonal'"
            :color="index === activeNote ? 'primary' : undefined"
          >
            {{ note.letter }} {{ note.hz }}
          </v-chip>
        </div>
        <div class="text-caption text-medium-emphasis mt-1">
          <template v-if="currentWord && !verseMode">
            {{ t('آية') }} {{ currentWord.verseIndex }}
            <template v-if="mode === 'letters'">
              · {{ currentWord.notes.length }} {{ t('حرف') }}
            </template>
          </template>
        </div>
      </div>
    </div>

    <SuraHumsPlayer
      v-model:grain="grain"
      v-model:mode="mode"
      v-model:volume="volume"
      v-model:tone-on="toneOn"
      :timing="timing"
      :is-playing="isPlaying"
      :is-looping="isLooping"
      :is-fullscreen="isFullscreen"
      :index="currentIndex"
      :total-words="timeline.length"
      :position="position"
      :total="total"
      :multiplier-warning="multiplierWarning"
      :grain-defaults="grainDefaults"
      :sound-tune="soundTune"
      :rendering="rendering"
      @play="play"
      @stop="stop"
      @seek="seek"
      @download="download"
      @update:is-looping="isLooping = $event"
      @fullscreen="toggleFullscreen"
    />
  </div>
</template>

<script setup>
import { t } from "@/i18n"
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from "vue"
import { useTheme } from "vuetify"
import {
  AUDIBLE_MAX_HZ,
  AUDIBLE_MIN_HZ,
  toneForLetter,
  wordToneFor,
} from "@/utils/wordTone"
import { useDataStore } from "@/stores/dataStore"
import { useStore } from "@/stores/appStore"
import {
  CYMATICS_DEFAULTS,
  CYMATICS_WORD_DEFAULTS,
} from "@/utils/cymatics"
import { useCymatics } from "@/hooks/useCymatics"
import { AUDIO_DEFAULTS, WAV_MAX_SECONDS, useHumsAudio } from "@/hooks/useHumsAudio"
import { useHumsTimeline } from "@/hooks/useHumsTimeline"
import SuraHumsPlayer from "./SuraHumsPlayer.vue"

const props = defineProps({
  verses: Array,
})

const dataStore = useDataStore()
const store = useStore()
const theme = useTheme()
const plateRef = ref(null)

const currentIndex = ref(0)
const isPlaying = ref(false)
const isLooping = ref(true)
const isFullscreen = ref(false)
// Timing defaults per mode. Letters need a slow clock for one figure per
// letter; words are one tone per word, so they run fast with a longer verse
// pause. Words also open on a lower multiplier: a word's frequency is the sum
// of its letters', so it sits well above a single letter and needs the step
// down to land in the same audible band. Switching mode applies that mode's set.
const TIMING = {
  letters: {
    speed: 0.25,
    multiplier: 0.1,
    letterSeconds: 0.05,
    wordStop: 0,
    wordsPerPulse: 3,
    phrasePause: 0.3,
    versePause: 0.5,
    sound: AUDIO_DEFAULTS,
  },
  words: {
    speed: 2.25,
    multiplier: 0.025,
    letterSeconds: 0.1,
    wordSeconds: 0.4,
    wordsPerPulse: 6,
    phrasePause: 0.3,
    versePause: 1,
    sound: AUDIO_DEFAULTS,
  },
  // A verse sums ~50 letters, so its frequency is ~100x a letter's: the step
  // down has to go further than word mode's. One fixed tone per verse, held.
  verses: {
    speed: 4,
    multiplier: 0.005,
    letterSeconds: 0.14,
    verseSeconds: 1,
    versePause: 0.5,
    // A held verse wants a wider echo and a duller, softer strike than the
    // letter run, so its sound is set per mode like its timing.
    sound: { reverb: 0.65, echo: 0.3, echoTime: 0.02, tone: 2000, attack: 0.078, release: 0.17 },
  },
}
// The plate gets one figure per letter on the sound's own clock, so the fastest
// speed still steps a figure for every letter rather than skipping.
const speed = ref(TIMING.letters.speed)
const multiplier = ref(TIMING.letters.multiplier)
const tuneHz = ref(0)
// Panel settings, kept in the form the UI shows. Words-per-pulse groups the
// sounded words into beats; the pauses then fall between beats and verses.
const wordsPerPulse = ref(TIMING.letters.wordsPerPulse)
const phrasePause = ref(TIMING.letters.phrasePause)
const versePause = ref(TIMING.letters.versePause)
// Sound lengths, in the form the UI shows and before the speed multiplier.
// letterSeconds is one letter's time in letter mode; wordSeconds is the whole
// word's time in word mode, so a long word no longer drags on.
const letterSeconds = ref(TIMING.letters.letterSeconds)
const wordSeconds = ref(TIMING.words.wordSeconds)
// Letter mode only: the stop after each word, so words part instead of running
// straight on. Word mode's own pause is the beat pause below.
const wordStop = ref(TIMING.letters.wordStop)
// Verse mode only: how long the one tone for a whole verse is held.
const verseSeconds = ref(4)
// The fixed reference tone is a switch, not a side effect of its slider: the
// verse always sounds unless this is on.
const toneOn = ref(false)
const CONCERT_PITCH = 440
// The player's settings as one object, so the panels bind to one prop instead of
// a dozen. reactive() only unwraps the refs on access, so these stay the same
// refs the timeline and the audio read.
const timing = reactive({
  speed,
  multiplier,
  tuneHz,
  wordsPerPulse,
  phrasePause,
  versePause,
  letterSeconds,
  wordSeconds,
  wordStop,
  verseSeconds,
})
let timer = null

// Each letter plays its own Quran-wide frequency, scaled by the multiplier.
const letterCounts = computed(() => dataStore.getQuranLetterCounts)
const letterHz = (letter) =>
  toneForLetter(letter, letterCounts.value, multiplier.value)

// Three ways to sound the same verses: letter by letter (each letter its own
// frequency), word by word, or a whole verse as one tone (the sum of every
// letter in it). Everything else — timeline, audio, plate, colours — is shared.
// Declared before useHumsTimeline, which branches on verseMode.
const mode = ref("letters")
const verseMode = computed(() => mode.value === "verses")
// Only word mode gives a word a fixed time; letter mode must span its letters.
const wordMode = computed(() => mode.value === "words")
// A verse slot is one big sum, so the same helper serves words and verses.
const slotHz = (slot) =>
  wordToneFor(slot?.notes, letterCounts.value, multiplier.value)

const { timeline } = useHumsTimeline(
  computed(() => props.verses),
  speed,
  letterSeconds,
  versePause,
  {
    wordsPerPulse,
    phrasePause,
    wordSeconds,
    wordStop,
    verseSeconds,
    verseMode,
    wordMode,
  },
)
const {
  volume,
  reverb,
  echo,
  echoTime,
  tone,
  resonance,
  attack,
  release,
  glide,
  wave,
  play: playNotes,
  playHeld,
  renderWav,
  playTone,
  silence,
  stopTone,
  dispose,
} = useHumsAudio()
// Handed to the sound menu as one object. reactive() unwraps the refs, so the
// menu's sliders read and write the hook's own settings, and the hook's
// watchers still fire.
const soundTune = reactive({
  reverb,
  echo,
  echoTime,
  tone,
  resonance,
  attack,
  release,
  glide,
  wave,
})
// The frequencies this mode actually sounds, so the colour spectrum spans the
// set being played instead of the whole hearing band. A low multiplier would
// otherwise use a few degrees of hue and the whole rainbow never shows.
const hzRange = computed(() => {
  const played =
    mode.value === "letters"
      ? timeline.value.flatMap((slot) => slot.notes.map(letterHz))
      : timeline.value.map(slotHz)
  // Not Math.min(...played): the whole Quran has too many letters for one call.
  let min = Infinity
  let max = 0
  for (const hz of played) {
    if (!(hz > 0)) continue
    if (hz < min) min = hz
    if (hz > max) max = hz
  }
  return max ? { min, max } : { min: AUDIBLE_MIN_HZ, max: AUDIBLE_MAX_HZ }
})
// Sounds outside the audible band go quiet instead of erroring. A few always do; it is
// said when they are more than a tenth of what is played.
const MOST_SILENT = 0.1
const multiplierWarning = computed(() => {
  const played = timeline.value.flatMap((slot) => (mode.value === "letters" ? slot.notes.map(letterHz) : [slotHz(slot)]))
  const share = (isSilent) => played.filter(isSilent).length / (played.length || 1)
  if (share((hz) => hz < AUDIBLE_MIN_HZ) > MOST_SILENT) return t("أخفض من مدى السمع")
  if (share((hz) => hz > AUDIBLE_MAX_HZ) > MOST_SILENT) return t("أعلى من مدى السمع")
  return ""
})
const cym = useCymatics(
  plateRef,
  computed(() => letterSeconds.value / speed.value),
  letterHz,
  hzRange,
)
// The physics values are owned by the canvas hook; the settings menu binds to
// this same object, so a slider moves the sand directly.
const grain = cym.tune
// Which grain preset t("افتراضي") restores, matching the active mode.
const grainDefaults = computed(() =>
  mode.value === "letters" ? CYMATICS_DEFAULTS : CYMATICS_WORD_DEFAULTS,
)
// Lifted to a top-level binding: a ref reached through the cym object is not
// unwrapped by the template, so comparing against it silently never matched.
const activeNote = cym.activeNote

// Sound and plate share one clock, so a letter strikes exactly when its figure
// retunes.
const stepSeconds = computed(() => letterSeconds.value / speed.value)

const total = computed(() =>
  timeline.value.length
    ? timeline.value[timeline.value.length - 1].start +
      timeline.value[timeline.value.length - 1].duration
    : 0,
)
const currentWord = computed(() => timeline.value[currentIndex.value])
// The sounding verse as plain words, so word mode can show the whole verse and
// mark where the tone currently is.
const verseWords = computed(() =>
  (currentWord.value?.verseText || "").split(/\s+/).filter(Boolean),
)
const hasEnded = ref(false)
const position = computed(() => (hasEnded.value ? total.value : currentWord.value?.start || 0))
// The word's letters and their frequencies, so the mapping is visible.
const currentNotes = computed(() =>
  (currentWord.value?.notes || []).map((letter) => ({
    letter,
    hz: Math.round(letterHz(letter)),
  })),
)

// Idle plate for the current mode, so a stopped player still shows a figure.
// Playback drives the plate itself, so this only acts when stopped; it resets
// the drive first so switching mode while stopped swaps the figure cleanly.
const showWord = (word) => {
  if (isPlaying.value) return
  cym.clearDrive()
  if (mode.value === "letters") return cym.showStatic(word?.notes)
  cym.showStaticHz(slotHz(word))
}

// Sounds the step's own tone: one held tone per word or verse, or the letter
// run. The plate follows it, so the figure and the note never disagree.
const startStep = (word) => {
  if (mode.value === "words") {
    // One frequency for the whole word, held for the word's fixed time (not the
    // slot, which also carries the pause); the plate shows one figure for it.
    playHeld(slotHz(word), wordSeconds.value / speed.value)
    return cym.startHzDrive(slotHz(word))
  }
  if (verseMode.value) {
    // One frequency for the whole verse, held for its own time.
    playHeld(slotHz(word), verseSeconds.value / speed.value)
    return cym.startHzDrive(slotHz(word))
  }
  // The letters run their course: the audio spans exactly the word's letters, at
  // the same step the timeline used, so no letter is cut short.
  playNotes(word.notes, letterHz, stepSeconds.value)
  // One figure per letter on the sound's own clock, so the highlighted letter
  // and the figure never run ahead of the note being heard.
  cym.startDrive(word.notes, stepSeconds.value * 1000)
}

const step = () => {
  const index = currentIndex.value
  const word = timeline.value[index]
  if (!word) return stop()
  // A fixed tone replaces the verse's own sound, so a playing run only advances
  // its timeline while that tone holds.
  if (!toneOn.value) startStep(word)
  // The tick only advances the index; the watch below starts the next word, so
  // a scrub and the timeline share one path.
  timer = setTimeout(() => {
    if (!isPlaying.value) return
    if (index < timeline.value.length - 1) return currentIndex.value++
    if (isLooping.value) return index ? (currentIndex.value = 0) : restart()
    stop()
    hasEnded.value = true
  }, word.duration * 1000)
}

const play = () => {
  if (!timeline.value.length) return
  // Played to the end: from the beginning again, not only the last word.
  if (hasEnded.value) currentIndex.value = 0
  hasEnded.value = false
  isPlaying.value = true
  step()
}

const rendering = ref(false)

// The sura as it sounds now: same timeline, same sliders, written to a file.
const download = async () => {
  if (rendering.value || !timeline.value.length) return
  if (total.value > WAV_MAX_SECONDS) return
  stop()
  rendering.value = true
  const held = verseMode.value
    ? verseSeconds.value / speed.value
    : wordSeconds.value / speed.value
  const events = timeline.value.map((slot) => {
    if (mode.value === "letters") {
      return { kind: "phrase", notes: slot.notes, step: stepSeconds.value, at: slot.start }
    }
    return { kind: "held", hz: slotHz(slot), duration: held, at: slot.start }
  })
  try {
    const blob = await renderWav({ seconds: total.value, hzFor: letterHz, events })
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    const label = { letters: t("حرف"), words: t("كلمة"), verses: t("آية") }[mode.value]
    link.href = url
    link.download = `${store.getTarget?.suraName || t("همس")}-${label}.wav`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
  } catch {
    // The browser refuses an offline buffer past its own limit.
  } finally {
    rendering.value = false
  }
}

const stop = () => {
  isPlaying.value = false
  clearTimeout(timer)
  timer = null
  silence()
  cym.clearDrive()
  showWord(currentWord.value)
}

// Scrubbing and the timer share one path: both move the index, and this watch
// starts the word at whatever index was landed on. Speed and multiplier changes
// land here too — they rebuild the timeline, so the sounding word must restart
// at the new pitch and the new length.
const restart = () => {
  if (!isPlaying.value) return
  clearTimeout(timer)
  silence()
  step()
}

watch(currentIndex, () => {
  hasEnded.value = false
  restart()
})

const seek = (index) => {
  currentIndex.value = index
}

// Real device fullscreen (like YouTube), not just a big CSS box: ask the browser
// to fullscreen the stage. The fullscreenchange listener keeps the flag and the
// button icon in step when the user exits with Esc or the system gesture.
const toggleFullscreen = () => {
  if (document.fullscreenElement) return document.exitFullscreen()
  // The whole page, with the stage over it: of a single element on the full screen the
  // browser hides everything else, the menus of the player too. Some browsers refuse.
  document.documentElement.requestFullscreen?.()?.catch(() => {})
}

// The sound begins at the chosen verse, and follows when another is chosen: from the text,
// from the arrows of a searched word, or with the next sura.
const goToVerse = () => {
  const at = Number(store.getTarget.verseIndex) || 1
  const { verseText, verseIndex } = props.verses?.[at - 1] || {}
  const slot = timeline.value.findIndex((item) => item.verseIndex === verseIndex && item.verseText === verseText)
  if (slot >= 0) currentIndex.value = slot
}
watch(() => [store.getTarget.fileName, store.getTarget.verseIndex, props.verses], goToVerse, { flush: "post" })

watch(timeline, (slots) => {
  const clamped = Math.max(slots.length - 1, 0)
  if (currentIndex.value > clamped) return (currentIndex.value = clamped)
  restart()
})
// The multiplier changes pitch only, so the timeline stays put and this watch
// is what restarts the sound.
watch(multiplier, restart)

// In a long verse the text follows the word that sounds.
let activePart = null
watch(currentWord, async () => {
  await nextTick()
  const box = activePart?.closest(".hums-word")
  if (mode.value !== "words" || !box) return
  box.scrollTo({ top: activePart.offsetTop - box.clientHeight / 2, behavior: "smooth" })
})

// Swapping suras while stopped should still show the new first word's figure.
watch(currentWord, () => showWord(currentWord.value))

// The fixed tone is a switch, not a slider side effect. Only the switch touches
// the run: while it is on the frequency slider just retunes the one held tone.
watch(toneOn, (on) => {
  if (on) {
    // A silent tone cannot be on.
    if (!tuneHz.value) tuneHz.value = CONCERT_PITCH
    playTone(tuneHz.value)
    return cym.setToneHz(tuneHz.value)
  }
  stopTone()
  cym.setToneHz(0)
  cym.clearDrive()
  if (isPlaying.value) return restart()
  showWord(currentWord.value)
})
// Retuning the held tone while it is on; ignored while the verse plays.
watch(tuneHz, (hz) => {
  if (!toneOn.value || !hz) return
  playTone(hz)
  cym.setToneHz(hz)
})

// Switching method mid-play restarts the word on the new path; while stopped it
// just swaps the idle figure. A fixed tone takes priority and is left alone.
watch(mode, (next) => {
  // Timings belong to the mode, so give the new mode its own defaults.
  const t = TIMING[next] || TIMING.letters
  speed.value = t.speed
  multiplier.value = t.multiplier
  if (t.letterSeconds !== undefined) letterSeconds.value = t.letterSeconds
  if (t.wordSeconds !== undefined) wordSeconds.value = t.wordSeconds
  if (t.wordStop !== undefined) wordStop.value = t.wordStop
  if (t.verseSeconds !== undefined) verseSeconds.value = t.verseSeconds
  if (t.wordsPerPulse !== undefined) wordsPerPulse.value = t.wordsPerPulse
  if (t.phrasePause !== undefined) phrasePause.value = t.phrasePause
  versePause.value = t.versePause
  // Verse mode carries its own sound shaping; the letter and word sets are the
  // shared defaults, so a mode with no sound key keeps whatever is already set.
  if (t.sound) Object.assign(soundTune, t.sound)
  // Grain physics is per mode too: each held-tone mode keeps one figure for its
  // whole slot, so it wants the calmer, denser set.
  const isHeld = next === "words" || next === "verses"
  Object.assign(grain, isHeld ? CYMATICS_WORD_DEFAULTS : CYMATICS_DEFAULTS)
  if (toneOn.value) return
  if (isPlaying.value) restart()
  else showWord(currentWord.value)
})

watch(
  () => store.getActiveSuraTab,
  (tab) => {
    if (tab === "hums") return
    stop()
    stopTone()
  },
)

watch(isFullscreen, async () => {
  await new Promise((resolve) => requestAnimationFrame(resolve))
  cym.resize()
})

// The browser is the source of truth for fullscreen: Esc or a system gesture
// must update the flag, the button icon, and the plate size.
const onFullscreenChange = () =>
  (isFullscreen.value = !!document.fullscreenElement)
document.addEventListener("fullscreenchange", onFullscreenChange)

// A theme switch changes both the tint and the sand colour, so repaint them.
watch(() => theme.current.value.dark, cym.clear)

onMounted(async () => {
  cym.resize()
  cym.setCounts(letterCounts.value)
  cym.start()
  // Letter counts are the source of the frequencies, so make sure they landed.
  await dataStore.getQuranData()
  cym.setCounts(dataStore.getQuranLetterCounts)
  goToVerse()
  showWord(currentWord.value)
})

onUnmounted(() => {
  stop()
  stopTone()
  dispose()
  document.removeEventListener("fullscreenchange", onFullscreenChange)
  if (document.fullscreenElement) document.exitFullscreen()
})
</script>

<style scoped>
.hums-stage {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

/* Over the page, and under the menus of the player. */
.hums-fullscreen {
  position: fixed;
  inset: 0;
  z-index: 1900;
  color: white;
  height: 100dvh;
  width: 100vw;
  background: black;
}

.hums-plate {
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 0;
  /* Always black, so the plate corners match the always-black canvas. */
  background: black;
}

.hums-exit {
  position: absolute;
  top: 8px;
  inset-inline-start: 8px;
}

.hums-word {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  /* A translucent scrim, so the figure glows through the text behind it. */
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(2px);
  max-height: 40%;
  overflow-y: auto;
  /* The plate is always black, so the overlay text is always light, whatever
     the app theme. */
  color: white;
}

.hums-word .text-medium-emphasis {
  color: rgba(255, 255, 255, 0.7) !important;
}

.hums-notes {
  min-height: 28px;
}

/* The sounding word, lifted out of the verse. */
.hums-active {
  color: rgb(var(--v-theme-primary));
  font-weight: 700;
}
</style>
