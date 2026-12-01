// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  devtools: { enabled: true },

  modules: ['@nuxt/eslint', '@nuxt/ui', '@nuxtjs/supabase'],

  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      titleTemplate: '%s · App',
    },
  },

  css: ['~/assets/css/main.css'],

  typescript: {
    strict: true,
  },

  supabase: {
    redirectOptions: {
      login: '/login',
      callback: '/confirm',
      // Public pages. Every other page requires a signed-in user.
      // The password pages must stay public: the visitor arrives from an email link, not yet signed in.
      exclude: ['/', '/mot-de-passe-oublie', '/nouveau-mot-de-passe'],
    },
  },

  runtimeConfig: {
    // Server-only secrets. Set them through env vars (NUXT_ANTHROPIC_API_KEY…), never here.
    anthropicApiKey: '',
    public: {
      // Public URL of the app (NUXT_PUBLIC_SITE_URL). Links in auth emails point here;
      // it must be listed in Supabase > Authentication > URL Configuration.
      siteUrl: 'http://localhost:3000',
    },
  },

  nitro: {
    preset: 'cloudflare_module',
    cloudflare: {
      // Generates .output/server/wrangler.json from wrangler.jsonc so `wrangler deploy` works from the repo root.
      deployConfig: true,
      nodeCompat: true,
    },
    experimental: {
      tasks: true,
    },
    // Cron expression -> task names. Keep in sync with `triggers.crons` in wrangler.jsonc (UTC).
    scheduledTasks: {
      '0 5 * * *': ['notes:daily-digest'],
    },
  },
})
