import type { Page } from '@playwright/test'

// EXTERNAL: The ui-sdk toast region adds visually hidden alert and status elements that match Playwright role locators even before an announcement.
const hasText = /\S/

export const alertsOn = (page: Page) => page.getByRole('alert').filter({ hasText })

export const statusesOn = (page: Page) => page.getByRole('status').filter({ hasText })

export const toastsOn = (page: Page) => page.getByRole('region', { name: 'Komunikaty' })
