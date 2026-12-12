import type { Page } from '@playwright/test'

export const checkWrittenAnswer = async (page: Page) => {
  const saved = page.waitForResponse(
    response => response.request().method() === 'POST' && response.url().endsWith('/answer'),
  )

  await page.getByRole('button', { name: 'Sprawdź' }).click()
  await saved
}
