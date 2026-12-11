import { expect } from '@playwright/test'
import { test } from '~e2e/fixtures/platform/test'

const pathOptions = /Opcje ścieżki: Konstrukcyjno-budowlana/

test('the profile shows the account and its configured path', async ({
  onboarded: { page, account },
}) => {
  await page.goto('/profil')

  await expect(page.getByText(account.email)).toBeVisible()
  await expect(page.getByRole('region', { name: 'Seria nauki' })).toContainText('0 dni')
  await page.getByRole('link', { name: 'Twoje ścieżki nauki' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Twoje ścieżki nauki' })).toBeVisible()
  await expect(page.getByRole('button', { name: pathOptions })).toBeVisible()
})

test('the path menu offers selection and archiving, not removal', async ({
  onboarded: { page },
}) => {
  await page.goto('/profil/sciezki')
  await page.getByRole('button', { name: pathOptions }).click()

  const menu = page.getByRole('menu', { name: pathOptions })
  await expect(menu.getByRole('menuitem', { name: 'Wybierz', exact: true })).toBeEnabled()
  await expect(menu.getByRole('menuitem', { name: 'Archiwizuj' })).toBeEnabled()
  await expect(menu.getByRole('menuitem', { name: 'Usuń', exact: true })).toBeDisabled()
})

test('a learner chooses, changes and clears the district chamber of a path in the profile', async ({
  onboarded: { page },
}) => {
  await page.goto('/profil/sciezki')

  const path = page
    .getByRole('listitem')
    .filter({ has: page.getByRole('button', { name: pathOptions }) })

  await expect(path.getByText('Izba okręgowa: nie wybrano')).toBeVisible()

  await page.getByRole('button', { name: pathOptions }).click()
  const menu = page.getByRole('menu', { name: pathOptions })
  await expect(menu.getByRole('menuitem', { name: 'Usuń izbę okręgową' })).toBeDisabled()
  await menu.getByRole('menuitem', { name: 'Wybierz izbę okręgową' }).click()

  const dialog = page.getByRole('dialog', { name: 'Izba okręgowa' })
  await dialog.getByRole('combobox', { name: 'Twoja izba okręgowa' }).click()
  await page
    .getByRole('option', { name: 'Dolnośląska Okręgowa Izba Inżynierów Budownictwa', exact: true })
    .click()
  await dialog.getByRole('button', { name: 'Zapisz izbę', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  await expect(
    path.getByText('Izba okręgowa: Dolnośląska Okręgowa Izba Inżynierów Budownictwa'),
  ).toBeVisible()

  await page.getByRole('button', { name: pathOptions }).click()
  await menu.getByRole('menuitem', { name: 'Zmień izbę okręgową' }).click()
  await dialog.getByRole('combobox', { name: 'Twoja izba okręgowa' }).click()
  await expect(page.getByRole('option', { name: /Okręgowa Izba Architektów RP/ })).toHaveCount(0)
  await page
    .getByRole('option', {
      name: 'Kujawsko-Pomorska Okręgowa Izba Inżynierów Budownictwa',
      exact: true,
    })
    .click()
  await dialog.getByRole('button', { name: 'Zapisz izbę', exact: true }).click()
  await expect(
    path.getByText('Izba okręgowa: Kujawsko-Pomorska Okręgowa Izba Inżynierów Budownictwa'),
  ).toBeVisible()

  await page.getByRole('button', { name: pathOptions }).click()
  await menu.getByRole('menuitem', { name: 'Usuń izbę okręgową' }).click()
  await expect(path.getByText('Izba okręgowa: nie wybrano')).toBeVisible()
  await page.reload()
  await expect(path.getByText('Izba okręgowa: nie wybrano')).toBeVisible()
})

test('the session page marks the current device and confirms signing out everywhere', async ({
  signedIn: { page },
}) => {
  await page.goto('/profil')
  await page.getByRole('link', { name: 'Aktywne sesje' }).click()
  await expect(page.getByRole('heading', { name: 'Aktywne sesje' })).toBeVisible()

  const current = page.getByRole('listitem').filter({ hasText: 'To urządzenie' })

  await expect(current).toBeVisible()
  await expect(current.getByRole('button', { name: /Wyloguj/ })).toHaveCount(0)

  const signOut = page.getByRole('button', { name: 'Wyloguj ze wszystkich urządzeń' })
  const confirmation = page.getByRole('dialog', { name: 'Wyloguj ze wszystkich urządzeń' })

  await signOut.click()
  await confirmation.getByRole('button', { name: 'Anuluj' }).click()
  await expect(current).toBeVisible()

  await signOut.click()
  await confirmation.getByRole('button', { name: 'Wyloguj ze wszystkich', exact: true }).click()
  await expect(page).toHaveURL('/')
})
