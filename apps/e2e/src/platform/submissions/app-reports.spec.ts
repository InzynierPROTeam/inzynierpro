import { expect } from '@playwright/test'
import { test } from '~e2e/fixtures/platform/test'
import { toastsOn } from '~e2e/support/live-regions'

test('a learner reports an idea about the app from the account menu and sees it in My reports', async ({
  onboarded: { page },
}) => {
  await page.goto('/ranking')
  await page.getByRole('button', { name: 'Menu konta' }).click()
  await page.getByRole('menuitem', { name: 'Zgłoś problem lub pomysł' }).click()

  const dialog = page.getByRole('dialog', { name: 'Zgłoś problem lub pomysł' })
  await dialog.getByRole('radio', { name: 'Pomysł' }).click()
  await dialog
    .getByRole('textbox', { name: 'Opis' })
    .fill('Ranking mógłby pokazywać też wynik z zeszłego tygodnia.')
  await dialog.getByRole('button', { name: 'Wyślij zgłoszenie' }).click()

  await expect(toastsOn(page).getByText('Dziękujemy za zgłoszenie.')).toBeVisible()
  await expect(dialog).toBeHidden()

  await page.goto('/profil/zgloszenia')

  const report = page
    .getByRole('region', { name: 'Moje zgłoszenia' })
    .getByRole('listitem')
    .filter({ hasText: 'Ranking mógłby pokazywać' })

  await expect(report).toContainText('Pomysł')
  await expect(report).toContainText('Przyjęte')
  await expect(report).toContainText('strona /ranking')
})
