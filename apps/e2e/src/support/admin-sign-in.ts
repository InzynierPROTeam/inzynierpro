import { expect, type Page } from '@playwright/test'

import { latestSignInCode, sentEmailCount } from './outbox'

export const signInToAdmin = async (page: Page, email: string) => {
  const previousEmailCount = await sentEmailCount(email)

  await page.getByRole('textbox', { name: 'E-mail' }).fill(email)
  await page.getByRole('button', { name: 'Wyślij kod' }).click()
  await expect(page.getByRole('heading', { name: 'Wprowadź kod' })).toBeVisible()
  await page
    .getByRole('textbox', { name: 'Kod weryfikacyjny' })
    .fill(await latestSignInCode(email, previousEmailCount))
}
