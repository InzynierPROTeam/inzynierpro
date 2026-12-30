import { expect } from '@playwright/test'
import { adminUrl } from '~e2e/environment'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { test } from '~e2e/fixtures/admin/test'
import { shareSession } from '~e2e/fixtures/shared/browser'

for (const [path, reject, restore, number] of [
  ['/kandydaci', 'Odrzuć', 'Przywróć', 1],
  ['/en/candidates', 'Reject', 'Restore', 6],
] as const) {
  test(`review a seeded candidate at ${path}`, async ({ visitor }) => {
    const staff = await createStaffAccount('staff', 'content:edit')
    await shareSession(visitor, staff.jar, adminUrl)
    await visitor.goto(path)
    await visitor.getByLabel(/^(Partia|Batch)$/).click()
    await visitor.getByRole('combobox', { name: /Szukaj partii|Search batches/ }).fill('POCHYL')
    await visitor.getByRole('option', { name: /Schody i pochylnie/ }).click()
    await visitor.getByRole('link', { name: `Jak ustalić wysokość stopnia? (${number})` }).click()
    await expect(visitor.getByRole('img', { name: 'Schody' })).toBeVisible()
    await visitor.getByRole('button', { name: reject, exact: true }).click()
    await visitor.getByRole('button', { name: restore, exact: true }).click()
    await expect(visitor.getByRole('button', { name: reject, exact: true })).toBeVisible()
  })
}

for (const [path, add, review, restore, invalid] of [
  [
    '/kandydaci',
    'Dodaj kandydata',
    'Oznacz do sprawdzenia',
    'Przywróć',
    'Podaj treść bez danych osobowych i linków.',
  ],
  [
    '/en/candidates',
    'Add candidate',
    'Flag for review',
    'Restore',
    'Enter text without personal details or links.',
  ],
] as const) {
  test(`create a candidate and flag a blocker at ${path}`, async ({ visitor }) => {
    const staff = await createStaffAccount('staff', 'content:edit')
    await shareSession(visitor, staff.jar, adminUrl)
    await visitor.goto(path)
    await visitor.getByRole('link', { name: add }).click()
    await visitor.getByRole('textbox').fill('Jak obliczyć wysokość stopnia?')
    await visitor.getByRole('button', { name: add }).click()
    await expect(visitor.getByRole('article')).toContainText('Jak obliczyć wysokość stopnia?')
    await visitor.getByRole('textbox').fill('private@example.test')
    await visitor.getByRole('button', { name: review }).click()
    await expect(visitor.getByText(invalid)).toBeVisible()
    await visitor.getByRole('textbox').fill('Sprawdzić podstawę prawną')
    await visitor.getByRole('button', { name: review }).click()
    await expect(visitor.getByText(/Sprawdzić podstawę prawną/)).toBeVisible()
    await visitor.getByRole('button', { name: restore, exact: true }).click()
    await expect(visitor.getByRole('button', { name: review })).toBeVisible()
  })
}

test('keep the selected batch and status when returning from a candidate', async ({ visitor }) => {
  const staff = await createStaffAccount('staff', 'content:edit')
  await shareSession(visitor, staff.jar, adminUrl)
  await visitor.goto('/kandydaci')
  await visitor.getByRole('combobox', { name: 'Status' }).click()
  await visitor.getByRole('option', { name: 'Zarezerwowany', exact: true }).click()
  await visitor.getByLabel('Partia', { exact: true }).click()
  await visitor.getByRole('option', { name: /Schody i pochylnie/ }).click()
  await expect(visitor.getByRole('table').getByRole('row')).toHaveCount(2)
  await visitor
    .getByRole('link', { name: 'Jak ustalić wysokość stopnia? (2)', exact: true })
    .click()
  await visitor.getByRole('main').getByRole('link', { name: 'Kandydaci na pytania' }).click()
  await expect(visitor.getByRole('combobox', { name: 'Status' })).toContainText('Zarezerwowany')
  await expect(visitor.getByLabel('Partia', { exact: true })).toContainText('Schody i pochylnie')
})
