import { expect, type Page } from '@playwright/test'
import { adminUrl, platformUrl } from '~e2e/environment'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { test } from '~e2e/fixtures/admin/test'
import { signInThroughApi, uniqueEmail } from '~e2e/fixtures/shared/auth'
import { shareSession, useOwnClientAddress } from '~e2e/fixtures/shared/browser'
import { signInToAdmin } from '~e2e/support/admin-sign-in'
import { toastsOn } from '~e2e/support/live-regions'

const openTeam = async (page: Page, manager: Awaited<ReturnType<typeof createStaffAccount>>) => {
  await shareSession(page, manager.jar, adminUrl)
  await page.goto('/zespol')
  await expect(page.getByRole('heading', { name: 'Zespół' })).toBeVisible()
  await expect(page).toHaveTitle(/^Zespół/)

  return manager
}

const openAddPage = async (page: Page, email: string) => {
  await page.getByRole('main').getByRole('link', { name: 'Dodaj osobę' }).click()
  await expect(page).toHaveURL(/\/zespol\/dodaj$/)
  await page.getByRole('textbox', { name: 'E-mail' }).fill(email)
}

const memberRow = async (page: Page, email: string) => {
  await page.getByRole('searchbox', { name: 'Szukaj po nazwie lub e-mailu' }).fill(email)
  await expect(page).toHaveURL(/\?search=/)

  return page.getByRole('row').filter({ hasText: email })
}

test('a seeded admin adds someone who then manages the team, and removes them', async ({
  visitor: page,
  browser,
}) => {
  const email = uniqueEmail('newcomer')
  const jar = await signInThroughApi(email, platformUrl)
  const newcomerContext = await browser.newContext({ baseURL: adminUrl })
  const newcomer = await newcomerContext.newPage()

  await useOwnClientAddress(newcomer)
  await shareSession(newcomer, jar, adminUrl)
  await newcomer.goto('/')
  await expect(newcomer).toHaveURL(/\/brak-dostepu$/)

  const manager = await createStaffAccount('admin')

  await page.goto('/')
  await signInToAdmin(page, manager.email)
  await expect(page.getByRole('navigation', { name: 'Nawigacja' })).toBeVisible()
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page).toHaveURL(/\/en\/?$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.getByRole('button', { name: 'Polski' }).click()
  await page.getByRole('link', { name: 'Zespół' }).click()

  await openAddPage(page, email)
  await page.getByRole('checkbox', { name: 'Zarządzanie zespołem' }).click()
  await page.getByRole('button', { name: 'Dodaj osobę' }).click()
  await expect(page).toHaveURL(/\/zespol$/)

  await newcomer.goto('/zespol')
  await expect(newcomer.getByRole('heading', { name: 'Zespół' })).toBeVisible()

  const row = await memberRow(page, email)

  await expect(row.getByText('Pracownik')).toBeVisible()
  await row.getByRole('button', { name: /^Akcje/ }).click()
  await page.getByRole('menuitem', { name: 'Zmień dostęp' }).click()
  await page.getByRole('dialog').getByRole('checkbox', { name: 'Zarządzanie zespołem' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Zapisz' }).click()
  await expect(row.getByText('Brak uprawnień')).toBeVisible()

  await newcomer.reload()
  await expect(newcomer).toHaveURL(/\/$/)

  await row.getByRole('link').click()
  await expect(page.getByRole('row').filter({ hasText: 'Rola: Pracownik' })).toContainText('Nadano')

  await page.getByRole('main').getByRole('link', { name: 'Zespół' }).click()
  await expect(page).toHaveURL(/\/zespol\?search=/)
  await row.getByRole('link').click()

  await page
    .getByRole('main')
    .getByRole('button', { name: /^Akcje/ })
    .click()
  await page.getByRole('menuitem', { name: 'Usuń z zespołu' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Usuń' }).click()

  await expect(page.getByRole('row').filter({ hasText: 'Odebrano' })).toHaveCount(2)

  await newcomer.reload()
  await expect(newcomer).toHaveURL(/\/brak-dostepu$/)

  await newcomerContext.close()
})

test('clearing the address clears the search box', async ({ visitor: page }) => {
  await openTeam(page, await createStaffAccount('staff', 'team:manage'))

  const search = page.getByRole('searchbox', { name: 'Szukaj po nazwie lub e-mailu' })

  await search.fill('nobody')
  await expect(page).toHaveURL(/search=nobody/)

  await page.getByRole('link', { name: 'Zespół' }).click()

  await expect(search).toHaveValue('')
})

test('an admin makes someone an admin', async ({ visitor: page }) => {
  const email = uniqueEmail('admin')

  await signInThroughApi(email, platformUrl)
  await openTeam(page, await createStaffAccount('admin'))

  await openAddPage(page, email)
  await page.getByRole('radio', { name: 'Administrator' }).click()
  await expect(page.getByRole('checkbox')).toHaveCount(0)
  await page.getByRole('button', { name: 'Dodaj osobę' }).click()
  await expect(page).toHaveURL(/\/zespol$/)

  const row = await memberRow(page, email)

  await expect(row.getByText('Administrator', { exact: true })).toBeVisible()
})

test('hidden columns are part of the address', async ({ visitor: page }) => {
  await openTeam(page, await createStaffAccount('staff', 'team:manage'))

  const emailHeading = page.getByRole('columnheader', { name: 'E-mail' })

  await page.getByRole('button', { name: 'Kolumny' }).click()
  await page.getByRole('menuitemcheckbox', { name: 'E-mail' }).click()

  await expect(page).toHaveURL(/hidden=email/)
  await expect(emailHeading).toHaveCount(0)

  await page.reload()

  await expect(page.getByRole('columnheader', { name: 'Nazwa' })).toBeVisible()
  await expect(emailHeading).toHaveCount(0)
})

test('a staff member learns that the person has to sign in first', async ({ visitor: page }) => {
  await openTeam(page, await createStaffAccount('staff', 'team:manage'))

  await openAddPage(page, uniqueEmail('stranger'))
  await expect(page.getByRole('radio', { name: 'Administrator' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Dodaj osobę' }).click()

  await expect(
    toastsOn(page).getByText('Ta osoba musi się najpierw zalogować na platformie.'),
  ).toBeVisible()
  await expect(page).toHaveURL(/\/zespol\/dodaj$/)
})
