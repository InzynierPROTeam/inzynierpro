import { expect } from '@playwright/test'
import { adminUrl } from '~e2e/environment'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { test } from '~e2e/fixtures/admin/test'
import { uniqueEmail } from '~e2e/fixtures/shared/auth'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { signInToAdmin } from '~e2e/support/admin-sign-in'

test('a learner is told they have no access and can sign out', async ({ visitor: page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/logowanie/)

  await signInToAdmin(page, uniqueEmail('learner'))

  await expect(page).toHaveURL(/\/brak-dostepu$/)
  await expect(page.getByRole('heading', { name: 'Brak dostępu' })).toBeVisible()

  await page.getByRole('main').getByRole('button', { name: 'Wyloguj się' }).click()
  await expect(page).toHaveURL(/\/logowanie/)
})

test('a staff member signs in and keeps the panel in English after switching', async ({
  visitor: page,
}) => {
  const { email } = await createStaffAccount('staff', 'team:manage')

  await page.goto('/')
  await signInToAdmin(page, email)
  await expect(page.getByRole('main').getByText('Zarządzanie zespołem')).toBeVisible()

  await page.getByRole('button', { name: 'English' }).click()

  await expect(page).toHaveURL(/\/en\/?$/)
  await expect(page.getByRole('main').getByText('Team management')).toBeVisible()

  await page.reload()
  await expect(page.getByRole('main').getByText('Team management')).toBeVisible()

  await page.goto('/')
  await expect(page).toHaveURL(/\/en\/?$/)
})

test('a session from the platform enters the panel without signing in again', async ({
  visitor: page,
}) => {
  const { email, jar } = await createStaffAccount('staff', 'team:manage')

  await shareSession(page, jar, adminUrl)
  await page.goto('/')

  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByText(email)).toBeVisible()
})

test('the panel is usable on a phone through the menu', async ({ visitor: page }) => {
  const { jar } = await createStaffAccount('staff', 'team:manage')

  await page.setViewportSize({ width: 375, height: 812 })
  await shareSession(page, jar, adminUrl)
  await page.goto('/')
  await page.getByRole('button', { name: 'Zwiń lub rozwiń menu' }).click()

  await page.getByRole('dialog').getByRole('link', { name: 'Start' }).click()

  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
})

test('the menu stays collapsed after a reload', async ({ visitor: page }) => {
  const { jar } = await createStaffAccount('staff')

  await shareSession(page, jar, adminUrl)
  await page.goto('/')

  const menu = page.getByRole('navigation', { name: 'Nawigacja' })

  await expect(menu).toBeVisible()
  await page.getByRole('button', { name: 'Zwiń lub rozwiń menu' }).click()
  await expect(menu).toBeHidden()

  await page.reload()

  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
  await expect(menu).toBeHidden()
})
