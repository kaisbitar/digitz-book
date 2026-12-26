import { onUnmounted, ref } from "vue"

// Records a short piece of speech. What becomes of it is up to `onDone(blob)`.
export const MOST_SECONDS = 120
const LEAST_SECONDS = 0.8
// Quieter than this all along is a room, not a voice. The model would make up words for it.
const VOICE = 0.012
const TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]

export const canDictate = () =>
  !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined" && TYPES.some((type) => MediaRecorder.isTypeSupported(type))

export function useDictation(onDone, onProblem) {
  const isRecording = ref(false)
  const seconds = ref(0)
  let end = null
  let turn = 0 // each start is its own: what was stopped before it began never begins

  const start = async () => {
    if (isRecording.value) return
    const mine = ++turn
    isRecording.value = true
    seconds.value = 0
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    } catch (error) {
      if (mine !== turn) return
      isRecording.value = false
      return onProblem(error.name === "NotAllowedError" ? "no_permission" : "no_microphone")
    }
    // Stopped, or the form closed, while the browser asked.
    if (mine !== turn) return stream.getTracks().forEach((track) => track.stop())
    const type = TYPES.find((item) => MediaRecorder.isTypeSupported(item))
    const recorder = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 32000 })
    const parts = []
    recorder.ondataavailable = ({ data }) => data.size && parts.push(data)

    const audio = new AudioContext()
    const meter = audio.createAnalyser()
    audio.createMediaStreamSource(stream).connect(meter)
    const levels = new Float32Array(meter.fftSize)
    let loudest = 0
    const startedAt = Date.now()
    const timer = setInterval(() => {
      meter.getFloatTimeDomainData(levels)
      loudest = Math.max(loudest, Math.sqrt(levels.reduce((sum, level) => sum + level * level, 0) / levels.length))
      seconds.value = (Date.now() - startedAt) / 1000
      if (seconds.value >= MOST_SECONDS) end?.()
    }, 100)

    recorder.onstop = () => {
      clearInterval(timer)
      stream.getTracks().forEach((track) => track.stop())
      audio.close()
      if (mine !== turn) return
      isRecording.value = false
      end = null
      if (seconds.value < LEAST_SECONDS || loudest < VOICE) return onProblem("silent")
      onDone(new Blob(parts, { type: type.split(";")[0] }))
    }
    end = () => recorder.state !== "inactive" && recorder.stop()
    recorder.start(1000)
  }
  // Without a result.
  const cancel = () => {
    turn += 1
    isRecording.value = false
    end?.()
    end = null
  }
  const stop = () => (end ? end() : cancel())
  onUnmounted(cancel)
  return { isRecording, seconds, start, stop, cancel }
}
