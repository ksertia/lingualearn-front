import { defineVitestConfig } from '@nuxt/test-utils/config'

process.env.NUXT_PUBLIC_API_BASE = 'http://localhost:3000/api'

export default defineVitestConfig({
    test: {
        environment: 'nuxt',
        globals: true,
    }
})
