import { test as base, type Page } from '@playwright/test'
import { useOwnClientAddress } from '~e2e/fixtures/shared/browser'

export const test = base.extend<{ visitor: Page }>({
  visitor: async ({ page }, use) => {
    await useOwnClientAddress(page)
    await use(page)
  },
})
