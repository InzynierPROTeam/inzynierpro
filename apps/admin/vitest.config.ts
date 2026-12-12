import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '~admin': new URL('./src', import.meta.url).pathname,
    },
  },
  test: {
    env: {
      VITE_API_URL: 'http://localhost:4000',
      VITE_APP_BASE_URL: 'http://localhost:8002',
    },
    setupFiles: ['./vitest.setup.ts'],
  },
})
