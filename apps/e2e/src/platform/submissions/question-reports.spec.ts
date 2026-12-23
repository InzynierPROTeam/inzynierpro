import { expect } from '@playwright/test'
import { test } from '~e2e/fixtures/platform/test'
import { toastsOn } from '~e2e/support/live-regions'

const buildingLaw = 'Ustawa z dnia 7 lipca 1994 r. — Prawo budowlane'

test('a learner reports an error after answering, is told about a repeat and sees the report in My reports', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny')
  await page.getByRole('link', { name: new RegExp(buildingLaw) }).click()
  await page.getByRole('link', { name: 'Zacznij naukę' }).click()
  await page.getByRole('button', { name: 'Zacznij sesję' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 8' })).toBeVisible()

  await page
    .getByRole('radiogroup', { name: 'Wybierz odpowiedź' })
    .getByRole('radio')
    .first()
    .click()
  await page.getByRole('button', { name: 'Sprawdź' }).click()

  const report = async () => {
    await page.getByRole('button', { name: 'Opcje sesji' }).click()
    await page.getByRole('menuitem', { name: 'Zgłoś błąd' }).click()
    const dialog = page.getByRole('dialog', { name: 'Zgłoś błąd w pytaniu' })
    await dialog.getByRole('radio', { name: 'Inny problem' }).click()
    await dialog.getByRole('button', { name: 'Wyślij zgłoszenie' }).click()
    await expect(dialog.getByText('Opisz krótko, na czym polega problem.')).toBeVisible()
    await dialog.getByRole('textbox', { name: 'Komentarz' }).fill('Brakuje rysunku do pytania.')
    await dialog.getByRole('button', { name: 'Wyślij zgłoszenie' }).click()

    return dialog
  }

  const dialog = await report()
  await expect(toastsOn(page).getByText('Dziękujemy za zgłoszenie.')).toBeVisible()
  await expect(dialog).toBeHidden()

  const repeated = await report()
  await expect(
    toastsOn(page).getByText('Ten problem z pytaniem został już przez Ciebie zgłoszony.'),
  ).toBeVisible()
  await expect(repeated).toBeVisible()

  await page.goto('/profil/zgloszenia')
  const reports = page.getByRole('region', { name: 'Moje zgłoszenia' })
  const item = reports.getByRole('listitem')

  await expect(item).toHaveCount(1)
  await expect(item).toContainText('Inny problem')
  await expect(item).toContainText('Przyjęte')
  await expect(item).toContainText('Brakuje rysunku do pytania.')
  await expect(item).toContainText('Sesja nauki pisemnej')
})
