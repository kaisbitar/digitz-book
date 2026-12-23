// Who is logged in. The app is open to everyone; the assistant and saving
// (sessions and notes) need a login. The server decides who has an account.
import { defineStore } from "pinia"
import { fetchMe, requestLogin } from "@/api/auth"

export const LOGIN_KEY = "RusulLogin"

export const useAuthStore = defineStore("auth", {
  state: () => ({
    email: null,
    token: null,
  }),

  persist: {
    key: LOGIN_KEY,
    storage: localStorage,
  },

  getters: {
    isAuthenticated: (state) => !!state.token,
  },

  actions: {
    async signIn(email, password) {
      const login = await requestLogin(email, password)
      this.$patch({ email: login.email, token: login.token })
    },

    // The browser remembers the login; only the server knows if it still holds.
    async check() {
      const { token } = this
      if (!token) return
      try {
        await fetchMe(token)
      } catch (error) {
        if (error.message === "login_required" && this.token === token) this.signOut()
      }
    },

    signOut() {
      this.$patch({ email: null, token: null })
    },
  },
})
