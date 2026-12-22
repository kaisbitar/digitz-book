// The conversation with the assistant, shared by the Ask page and the panel
// beside the search results. It is kept only when a study session is open
// (sessionStore), otherwise it ends with the page.
import { defineStore } from "pinia"
import { askAssistant, fetchAssistantStatus } from "@/api/assistant"
import { locale } from "@/i18n"

// Kept outside the state: it cannot be saved.
let request = null

export const useAssistantStore = defineStore("assistant", {
  state: () => ({
    // { role, content, sources?, error?, stopped?, cut? }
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
      if (!content || this.loading) return
      this.messages.push({ role: "user", content })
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
        .map(({ role, content }) => ({ role, content }))
      this.messages.push({ role: "assistant", content: "" })
      const reply = this.messages.at(-1)

      const controller = new AbortController()
      request = controller
      this.loading = true
      try {
        await askAssistant({
          messages: history,
          locale,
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
        if (controller.signal.aborted) reply.stopped = true
        else reply.error = error.message
        if (reply.error === "not_connected") this.connected = false
      } finally {
        if (request === controller) {
          request = null
          this.loading = false
          this.tool = null
        }
      }
    },

    stop() {
      request?.abort()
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
