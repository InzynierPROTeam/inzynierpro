import { expect } from '@playwright/test'
import { test } from '~e2e/test/fixtures'

const buildingLaw = 'Ustawa z dnia 7 lipca 1994 r. — Prawo budowlane'

test('a learner earns a badge, finds it in the notification bell and marks it read', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny')
  await expect(page.getByRole('button', { name: 'Powiadomienia', exact: true })).toBeVisible()

  await page.getByRole('link', { name: new RegExp(buildingLaw) }).click()
  await page.getByRole('button', { name: 'Zacznij naukę' }).click()
  await page.getByRole('button', { name: 'Zacznij sesję' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 8' })).toBeVisible()

  await page
    .getByRole('radiogroup', { name: 'Wybierz odpowiedź' })
    .getByRole('radio')
    .first()
    .click()
  await page.getByRole('button', { name: 'Sprawdź' }).click()
  await page.getByRole('button', { name: 'Opcje sesji' }).click()
  await page.getByRole('menuitem', { name: 'Zakończ sesję' }).click()

  await expect(page.getByText('Nowa odznaka: Pierwsza ukończona sesja')).toBeVisible()

  await page.getByRole('button', { name: 'Powiadomienia, nieprzeczytane: 1' }).click()

  const notification = page
    .getByRole('list', { name: 'Lista powiadomień' })
    .getByRole('listitem')
    .filter({ hasText: 'Pierwsza ukończona sesja' })

  await expect(notification).toContainText('Nowa odznaka')
  await notification.getByRole('button', { name: 'Oznacz jako przeczytane' }).click()

  await expect(notification.getByRole('button', { name: 'Oznacz jako przeczytane' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Powiadomienia', exact: true })).toBeVisible()
})
