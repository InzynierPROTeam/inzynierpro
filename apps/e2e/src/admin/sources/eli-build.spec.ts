import { expect } from '@playwright/test'
import { adminUrl } from '~e2e/environment'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { test } from '~e2e/fixtures/admin/test'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { expectNoSidewaysScroll } from '~e2e/support/admin-content'

for (const width of [375, 1280]) {
  test(`a source manager imports a draft edition from ELI at ${width} px`, async ({
    visitor: page,
  }) => {
    const staff = await createStaffAccount('staff', 'sources:manage')
    await page.setViewportSize({ width, height: 812 })
    await shareSession(page, staff.jar, adminUrl)
    await page.goto('/zrodla')
    await page.getByRole('link', { name: 'Dodaj z ELI' }).click()
    await expect(page.getByRole('heading', { name: 'Dodaj z ELI' })).toBeVisible()
    await expectNoSidewaysScroll(page)

    const input = page.getByRole('textbox', { name: 'Link lub identyfikator ELI' })
    await input.fill('https://eli.gov.pl/eli/DU/2025/418/tj')
    await page.getByRole('button', { name: 'Rozpocznij import' }).click()
    await expect(page.getByText('Import aktu DU/2025/418 zakończony.')).toBeVisible()
    await expectNoSidewaysScroll(page)
    await page.reload()
    await page.getByRole('link', { name: 'Otwórz wydanie' }).click()
    await expect(page.getByRole('heading', { name: 'Dz.U. 2025 poz. 418' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Opublikuj wydanie' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Otwórz PDF' })).toBeVisible()
    await page.getByRole('link', { name: 'Dodaj z ELI' }).click()
    await expect(page.getByText('Import aktu DU/2025/418 zakończony.')).toBeVisible()
  })
}
