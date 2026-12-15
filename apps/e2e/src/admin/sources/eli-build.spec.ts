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

test('a source manager builds a syllabus edition and sees missing official HTML', async ({
  visitor: page,
}) => {
  const staff = await createStaffAccount('staff', 'sources:manage')
  await shareSession(page, staff.jar, adminUrl)
  await page.goto('/zrodla')
  await page.getByRole('link', { name: 'Dodaj z ELI' }).click()
  await page.getByRole('textbox', { name: 'Link lub identyfikator ELI' }).fill('DU/2025/418')
  await page.getByRole('combobox', { name: 'Tryb nowelizacji' }).click()
  await page.getByRole('option', { name: 'Zmiany wskazane w wykazie' }).click()
  const date = page.getByLabel('Stan prawny na dzień')

  await page.getByRole('button', { name: 'Rozpocznij import' }).click()
  await expect(date).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByText('Podaj poprawną datę stanu prawnego.')).toBeVisible()
  await date.fill('2026-01-01')
  await page
    .getByRole('textbox', { name: 'Przepisy zmieniające (po jednym w wierszu)' })
    .fill('DU/2025/1080 art.41')

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 812 })
    await expectNoSidewaysScroll(page)
  }

  await page.getByRole('button', { name: 'Rozpocznij import' }).click()
  await page.getByRole('button', { name: /Ostrzeżenia/ }).click()
  await expect(
    page.getByText(/Artykuł zmieniający jest niedostępny w HTML\. DU\/2025\/1080 art\.41/),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Otwórz wydanie' }).click()
  await expect(
    page.getByRole('heading', { name: 'tekst ujednolicony wg wykazu, stan na 2026-01-01' }),
  ).toBeVisible()
})
