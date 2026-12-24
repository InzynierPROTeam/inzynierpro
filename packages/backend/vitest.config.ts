import { legacyModules } from '@inzpro/tools/architecture-policy'
import { defineConfig } from 'vitest/config'

const unitTimeout = 30_000
const legacyTimeout = 90_000
const integrationTimeout = 30_000

const integrationFiles = 'src/**/*.integration.test.ts'

const legacyFiles = [
  `src/modules/{${legacyModules.join(',')}}/**/*.test.ts`,
  'src/testing/legacy/**/*.test.ts',
]

process.loadEnvFile(new URL('./.env.test', import.meta.url))

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    coverage: {
      exclude: [`src/modules/{${legacyModules.join(',')}}/**`, 'src/testing/**'],
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts'],
          exclude: [integrationFiles, ...legacyFiles],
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
      {
        extends: true,
        test: {
          name: 'legacy',
          include: legacyFiles,
          exclude: [integrationFiles],
          globalSetup: ['src/testing/legacy/GlobalSetup.ts'],
          isolate: false,
          testTimeout: legacyTimeout,
          hookTimeout: legacyTimeout,
        },
      },
    ],
  },
})
