import { defineConfig } from 'vitest/config'

const integrationTimeout = 30_000

export default defineConfig({
  test: {
    isolate: false,
    testTimeout: integrationTimeout,
    hookTimeout: integrationTimeout,
    setupFiles: ['./src/test/setup.ts'],
  },
})
