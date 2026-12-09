import type { Page } from '@playwright/test'

// EXTERNAL: ui-sdk mounts a visually hidden role=alert and role=status live region on every page for its own announcements, so unfiltered role queries match them; they stay empty until something is announced.
const hasText = /\S/

export const alertsOn = (page: Page) => page.getByRole('alert').filter({ hasText })

export const statusesOn = (page: Page) => page.getByRole('status').filter({ hasText })
