// The conversation with the assistant, shared by the Ask page and the panel
// beside the search results. It is kept only when a study session is open
// (sessionStore), otherwise it ends with the page.
import { defineStore } from "pinia"
import { askAssistant, fetchAssistantStatus } from "@/api/assistant"
import { locale, t } from "@/i18n"
import { useStore } from "@/stores/appStore"
import { MAX_QUESTION } from "@/utils/questions"
import { useAuthStore } from "@/stores/authStore"

// The server reads no more than this of the conversation, and refuses a body
// that grows without end.
const HISTORY_MESSAGES = 8
const HISTORY_CHARS = 6000

// Kept outside the state: it cannot be saved.
let request = null
// The page is being left: what breaks off now is no fault of the connection. The question
// stays, with the offer to ask it again.
let isLeaving = false
window.addEventListener("pagehide", () => (isLeaving = true))
window.addEventListener("pageshow", () => (isLeaving = false))
window.addEventListener("beforeunload", () => {
  isLeaving = true
  setTimeout(() => (isLeaving = false), 3000)
})

export const useAssistantStore = defineStore("assistant", {
  state: () => ({
    // { role, content, at?, sources?, error?, stopped?, cut? }
    messages: [],
    loading: false,
    // The tool the model is using now.
    tool: null,
    // null until the server has been asked.
    connected: null,
    // A question that came while an answer was being written: it is asked after it.
    waiting: "",
    // The conversation that was just put aside, to be brought back.
    putAside: null,
  }),

  actions: {
    async checkConnection() {
      try {
        this.connected = (await fetchAssistantStatus()).connected
      } catch {
        this.connected = null
      }
    },

    async ask(question) {
      const content = String(question || "").trim()
      if (!content || !useAuthStore().isAuthenticated) return
      if (this.loading) return (this.waiting = content)
      this.putAside = null
      this.messages.push({ role: "user", content, at: Date.now() })
      await this.answer()
    },

    // Asks again for the last question.
    async retry() {
      if (this.loading) return
      if (this.messages.at(-1)?.role === "assistant") this.messages.pop()
      if (this.messages.at(-1)?.role === "user") await this.answer()
    },

    async answer() {
      const history = this.messages
        // One question that was too long would make every later one fail as well.
        .filter((m) => m.content && !m.error && !(m.role === "user" && m.content.length > MAX_QUESTION))
        .slice(-HISTORY_MESSAGES)
        .map(({ role, content }) => ({ role, content: content.slice(0, HISTORY_CHARS) }))
      this.messages.push({ role: "assistant", content: "" })
      const reply = this.messages.at(-1)

      const controller = new AbortController()
      request = controller
      this.loading = true
      try {
        await askAssistant({
          messages: history,
          locale,
          token: useAuthStore().token,
          signal: controller.signal,
          onEvent: (event) => {
            if (event.type === "status") this.tool = event.tool
            if (event.type === "text") {
              this.tool = null
              reply.content += event.text
            }
            if (event.type === "done") {
              reply.sources = event.sources
              reply.cut = event.cut
              if (event.empty) reply.error = "empty"
              this.connected = true
            }
          },
        })
      } catch (error) {
        if (!controller.signal.aborted && !isLeaving) reply.error = error.message
        if (reply.error === "not_connected") this.connected = false
        if (reply.error === "login_required") {
          useStore().notice = t("انتهى تسجيل دخولك. سجّل الدخول من جديد، ومحادثتك محفوظة.")
          useAuthStore().signOut()
        }
      } finally {
        if (request === controller) {
          request = null
          this.loading = false
          this.tool = null
        }
      }
      const next = this.waiting
      this.waiting = ""
      if (!next || this.loading) return
      // The login has ended meanwhile: the question stands there, to be asked again.
      if (useAuthStore().isAuthenticated) await this.ask(next)
      else this.messages.push({ role: "user", content: next, at: Date.now() })
    },

    startAnew() {
      const { messages } = this
      this.load()
      this.putAside = messages.length ? messages : null
    },
    bringBack() {
      const messages = this.putAside
      this.putAside = null
      if (messages && !this.messages.length) this.messages = messages
    },

    stop() {
      if (!request) return
      // Marked at once, so a session saved now does not call the answer complete.
      const reply = this.messages.at(-1)
      if (reply?.role === "assistant") reply.stopped = true
      request.abort()
    },

    // Replaces the conversation, for example when a session is reopened.
    load(messages = []) {
      this.stop()
      request = null
      this.loading = false
      this.tool = null
      this.waiting = ""
      this.putAside = null
      this.messages = messages.map((message) => ({ ...message }))
    },
  },
})
