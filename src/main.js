/**
 * main.js
 *
 * Bootstraps Vuetify and other plugins then mounts the App`
 */

// Plugins
import { registerPlugins } from '@/plugins'

// Components
import App from './App.vue'
import { applyDocumentLocale } from '@/i18n'
import { closeByTapBeside } from '@/utils/topWindow'

// Composables
import { createApp } from 'vue'

// Remove legacy keys from the old persist config. The full Quran is no
// longer cached in localStorage (it broke the mobile quota; it refetches).
// 'auth-store' is the login from before our own API had one.
for (const key of ['data', 'Quran', 'quran-data-store', 'auth-store']) {
  localStorage.removeItem(key)
}

applyDocumentLocale()

const app = createApp(App)

registerPlugins(app)

app.mount('#app')
closeByTapBeside()
