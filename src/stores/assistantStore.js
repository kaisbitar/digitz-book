// The conversation with the assistant, shared by the Ask page and the panel
// beside the search results. It is kept only when a study session is open
// (sessionStore), otherwise it ends with the page.
import { defineStore } from "pinia"
import { askAssistant, fetchAssistantStatus } from "@/api/assistant"
import { locale } from "@/i18n"
import { useAuthStore } from "@/stores/authStore"

// The server reads no more than this of the conversation, and refuses a body
// that grows without end.
const HISTORY_MESSAGES = 8
const HISTORY_CHARS = 6000

// Kept outside the state: it cannot be saved.
let request = null

export const useAssistantStore = defineStore("assistant", {
  state: () => ({
    // { role, content, at?, sources?, error?, stopped?, cut? }
    messages: [],
    loading: false,
    // The tool the model is using now.
    tool: null,
    // null until the server has been asked.
    connected: null,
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
      if (!content || this.loading || !useAuthStore().isAuthenticated) return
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
        .filter((m) => m.content && !m.error)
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
        if (!controller.signal.aborted) reply.error = error.message
        if (reply.error === "not_connected") this.connected = false
        if (reply.error === "login_required") useAuthStore().signOut()
      } finally {
        if (request === controller) {
          request = null
          this.loading = false
          this.tool = null
        }
      }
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
      this.messages = messages.map((message) => ({ ...message }))
    },
  },
})
