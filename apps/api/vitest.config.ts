import { defineConfig } from 'vitest/config'

const integrationTimeout = 30_000

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['src/**/*.test.ts'],
    globalSetup: ['src/test/global-setup.ts'],
    isolate: false,
    testTimeout: integrationTimeout,
    hookTimeout: integrationTimeout,
  },
})
