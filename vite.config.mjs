// Plugins
import AutoImport from "unplugin-auto-import/vite"
import Components from "unplugin-vue-components/vite"
import Fonts from "unplugin-fonts/vite"
import Layouts from "vite-plugin-vue-layouts"
import Vue from "@vitejs/plugin-vue"
import VueRouter from "unplugin-vue-router/vite"
import Vuetify, { transformAssetUrls } from "vite-plugin-vuetify"

// Utilities
import { defineConfig } from "vite"
import { fileURLToPath, URL } from "node:url"

// The fonts plugin preloads the icon font in all four formats, about 3 MB more
// than a browser needs. Every browser we support reads woff2.
const onlyWoff2Preload = {
  name: "only-woff2-preload",
  enforce: "post",
  transformIndexHtml: {
    order: "post",
    handler: (html) => html.replace(/\s*<link rel="preload" as="font" type="font\/(?!woff2")[^>]*>/g, ""),
  },
}

// https://vitejs.dev/config/
export default defineConfig({
  base: "/app/",
  plugins: [
    VueRouter(),
    Layouts(),
    Vue({
      template: { transformAssetUrls },
    }),
    // https://github.com/vuetifyjs/vuetify-loader/tree/master/packages/vite-plugin#readme
    Vuetify({
      autoImport: true,
      styles: {
        configFile: "src/styles/settings.scss",
      },
    }),
    Components(),
    Fonts({
      google: {
        families: [
          {
            // The one typeface of the interface, for Arabic and Latin.
            name: "Almarai",
            styles: "wght@400;700",
          },
        ],
      },
    }),
    AutoImport({
      imports: ["vue", "vue-router"],
      eslintrc: {
        enabled: true,
      },
      vueTemplate: true,
    }),
    onlyWoff2Preload,
  ],
  define: {
    "process.env": {
      VITE_APP_BASE_URL: "http://localhost:8000/app",
      VITE_APP_APP_KEY: "base64:PP5kH0laaZMs6HUqchPSnEw/lb2ueJ68KFVa0DRUTic=",
    },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
    extensions: [".js", ".json", ".jsx", ".mjs", ".ts", ".tsx", ".vue"],
  },
  server: {
    port: 8000,
  },
  build: {
    sourcemap: true,
  },
})
