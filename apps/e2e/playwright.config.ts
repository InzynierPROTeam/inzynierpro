import { defineConfig, devices } from '@playwright/test'
import { Duration } from 'effect'

import { adminUrl, apiUrl, outboxPath, platformUrl } from './src/environment'

const isCI = process.env.CI !== undefined

const platformEnv = {
  NODE_ENV: 'production',
  PORT: new URL(platformUrl).port,
  VITE_API_URL: apiUrl,
  VITE_APP_BASE_URL: platformUrl,
  VITE_MAIN_PAGE_BASE_URL: 'http://localhost:8100',
  VITE_GOOGLE_TAG_MANAGER_ID: '',
  VITE_META_PIXEL_ID: '',
}

const adminEnv = {
  NODE_ENV: 'production',
  PORT: new URL(adminUrl).port,
  VITE_API_URL: apiUrl,
  VITE_APP_BASE_URL: adminUrl,
}

const builtPreview = (workspace: string, port: string) =>
  `turbo build --filter=${workspace}^... && pnpm --filter ${workspace} exec vite build && pnpm --filter ${workspace} exec vite preview --port ${port} --strictPort`

export default defineConfig({
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  workers: isCI ? 2 : undefined,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  failOnFlakyTests: isCI,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    locale: 'pl-PL',
    timezoneId: 'Europe/Warsaw',
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'platform',
      testDir: './src/platform',
      use: { ...devices['Desktop Chrome'], baseURL: platformUrl },
    },
    {
      name: 'admin',
      testDir: './src/admin',
      timeout: Duration.toMillis(Duration.seconds(90)),
      use: { ...devices['Desktop Chrome'], baseURL: adminUrl },
    },
  ],
  webServer: [
    {
      command: 'pnpm --filter @inzpro/backend e2e:serve',
      url: `${apiUrl}/api/v1/health-check`,
      env: {
        PORT: new URL(apiUrl).port,
        BETTER_AUTH_URL: apiUrl,
        ADMIN_URL: adminUrl,
        TRUSTED_ORIGINS: `${platformUrl},${adminUrl}`,
        TRUSTED_CLIENT_IP_HEADER: 'x-forwarded-for',
        E2E_OUTBOX: outboxPath,
      },
      reuseExistingServer: false,
      timeout: Duration.toMillis(Duration.minutes(3)),
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      command: builtPreview('@inzpro/platform', platformEnv.PORT),
      url: platformUrl,
      env: platformEnv,
      reuseExistingServer: false,
      timeout: Duration.toMillis(Duration.minutes(5)),
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      command: builtPreview('@inzpro/admin', adminEnv.PORT),
      url: adminUrl,
      env: adminEnv,
      reuseExistingServer: false,
      timeout: Duration.toMillis(Duration.minutes(5)),
      stdout: 'ignore',
      stderr: 'pipe',
    },
  ],
})
