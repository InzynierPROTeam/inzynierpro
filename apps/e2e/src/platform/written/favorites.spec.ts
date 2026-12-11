import { expect } from '@playwright/test'
import { test } from '~e2e/fixtures/platform/test'

const buildingLaw = 'Ustawa z dnia 7 lipca 1994 r. — Prawo budowlane'

test('a learner marks a favourite, completes a favourites session and sees its summary', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny')
  await page.getByRole('link', { name: new RegExp(buildingLaw) }).click()
  await page.getByRole('link', { name: 'Zacznij naukę' }).click()
  await page.getByRole('button', { name: 'Zacznij sesję' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 8' })).toBeVisible()

  await page.getByRole('button', { name: 'Dodaj do ulubionych' }).click()
  await expect(page.getByRole('button', { name: 'Usuń z ulubionych' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await page.goto('/pisemny')
  await page.getByRole('link', { name: new RegExp(buildingLaw) }).click()
  await page
    .getByRole('region', { name: 'Ulubione z kategorii' })
    .getByRole('link', { name: 'Zobacz ulubione' })
    .click()
  await expect(page.getByRole('heading', { level: 1, name: 'Ulubione z kategorii' })).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'Lista ulubionych' }).getByRole('listitem'),
  ).toHaveCount(1)

  await page.goto('/pisemny/ulubione')
  const favoritesSession = page.getByRole('region', { name: 'Sesja ulubionych' })
  await expect(favoritesSession).toContainText('Ulubione pytania: 1')
  await favoritesSession.getByRole('link', { name: 'Ucz się ulubionych' }).click()

  await expect(
    page.getByRole('heading', { level: 1, name: 'Zacznij sesję ulubionych' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Zacznij sesję ulubionych' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 1' })).toBeVisible()

  const firstAnswer = page
    .getByRole('radiogroup', { name: 'Wybierz odpowiedź' })
    .getByRole('radio')
    .first()

  await firstAnswer.click()
  await page.getByRole('button', { name: 'Sprawdź' }).click()
  await expect(firstAnswer).toBeDisabled()

  await page.getByRole('button', { name: 'Zobacz podsumowanie' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Podsumowanie sesji' })).toBeVisible()
  await expect(page.getByText('Ulubione pytania', { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Kontynuuj sesję' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 8' })).toBeVisible()
})
