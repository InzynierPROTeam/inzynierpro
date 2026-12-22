import { defineConfig } from 'vitest/config'

const legacyTimeout = 90_000
const integrationTimeout = 30_000

const integrationFiles = 'src/**/*.integration.test.ts'
const unitFiles = 'src/**/*.unit.test.ts'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: [unitFiles],
          isolate: false,
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: [integrationFiles],
          globalSetup: ['src/test/harness/global-setup.ts'],
          setupFiles: ['src/test/harness/keep-shared-api.ts'],
          isolate: false,
          testTimeout: integrationTimeout,
          hookTimeout: integrationTimeout,
        },
      },
      {
        extends: true,
        test: {
          name: 'legacy',
          include: ['src/**/*.test.ts'],
          exclude: [integrationFiles, unitFiles],
          globalSetup: ['src/test/global-setup.ts'],
          isolate: false,
          testTimeout: legacyTimeout,
          hookTimeout: legacyTimeout,
        },
      },
    ],
  },
})
