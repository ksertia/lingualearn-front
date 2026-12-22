// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite'

const apiProxyTarget = process.env.API_PROXY_TARGET?.replace(/\/+$/, '')

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  devServer: {
    port: Number(process.env.PORT) || 3200
  },

  css: [
    '~/assets/css/main.css',
    "quill/dist/quill.snow.css"
  ],

  modules: ['@pinia/nuxt', '@nuxtjs/i18n'],

  i18n: {
    defaultLocale: 'fr',
    strategy: 'prefix_except_default',
    langDir: 'locales',
    locales: [
      { code: 'fr', language: 'fr-FR', name: 'Français', file: 'fr.json' },
      { code: 'en', language: 'en-US', name: 'English', file: 'en.json' }
    ],
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'i18n_redirected',
      redirectOn: 'root',
      alwaysRedirect: false,
      fallbackLocale: 'fr',
    },
  },

  vite: {
    plugins: [tailwindcss()],
    build: {
      sourcemap: false,
    },
  },
  // Le navigateur appelle l'API en same-origin (HTTPS) ; le serveur Nuxt relaie vers le backend HTTP.
  // Évite l'erreur "Mixed Content". Cible modifiable via API_PROXY_TARGET.
  routeRules: apiProxyTarget
    ? {
        '/api/v1/**': {
          proxy: `${apiProxyTarget}/api/v1/**`,
        },
      }
    : {},
  runtimeConfig: {
    public: {
      // Relatif par défaut. Ne pas définir NUXT_PUBLIC_API_BASE avec une URL http:// en prod.
      // Service methods append `/v1/...`; keeping `/api` here avoids
      // producing `/api/v1/v1/...` and matches the same-origin proxy rule.
      apiBase: '/api',
      discoverApiBase: '',
      realtimeUrl: process.env.NUXT_PUBLIC_REALTIME_URL || '',
    },
    apiSecret: '',
  },
  // Transition entre les pages 

  app: {
    // pageTransition: {
    //   name: 'page', mode: 'out-in'
    // },
    head: {
      title: 'TiBi - Plateforme de gestion de contenu de langues tranditionnelles africaines',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      ],
      link: [
        { rel: 'icon', type: 'image/png', href: '/icons/tibi-logo-final.png' },
      ]
      ,
      script: [
        {
          innerHTML: "(function(){try{var m=localStorage.getItem('theme-mode')||'system';var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light'}catch(e){}})();",
        },
      ],
    }
  }

});
