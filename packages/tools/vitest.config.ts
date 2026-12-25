import { defineConfig } from 'vitest/config'

const integrationTimeout = 30_000
const setup = './src/test/setup.ts'
const ruleTests = 'src/oxlint/conventions/**/*.test.ts'

export default defineConfig({
  test: {
    isolate: false,
    testTimeout: integrationTimeout,
    hookTimeout: integrationTimeout,
    projects: [
      {
        extends: true,
        test: {
          name: 'rules',
          include: [ruleTests],
          setupFiles: [setup, './src/test/legacy-fixtures.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'repository',
          include: ['src/**/*.test.ts'],
          exclude: [ruleTests],
          setupFiles: [setup],
        },
      },
    ],
  },
})
