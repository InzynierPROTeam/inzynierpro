import { defineConfig } from 'vitest/config'

const unitTimeout = 30_000
const integrationTimeout = 30_000

const integrationFiles = 'src/**/*.integration.test.ts'

process.loadEnvFile(new URL('./.env.test', import.meta.url))

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    coverage: {
      exclude: ['src/testing/**'],
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts'],
          exclude: [integrationFiles],
          isolate: false,
          testTimeout: unitTimeout,
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: [integrationFiles],
          globalSetup: ['src/testing/GlobalSetup.ts'],
          setupFiles: ['src/testing/KeepSharedApi.ts'],
          isolate: false,
          testTimeout: integrationTimeout,
          hookTimeout: integrationTimeout,
        },
      },
    ],
  },
})
