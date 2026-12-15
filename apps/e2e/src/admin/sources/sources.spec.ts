import { expect } from '@playwright/test'
import { SecureRandom } from 'effect/crypto'
import { PDFDocument } from 'pdf-lib'
import { adminUrl } from '~e2e/environment'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { test } from '~e2e/fixtures/admin/test'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { expectNoSidewaysScroll } from '~e2e/support/admin-content'

for (const width of [375, 1280]) {
  test(`a source manager maintains documents at ${width} px`, async ({ visitor: page }) => {
    const staff = await createStaffAccount('staff', 'sources:manage')
    await page.setViewportSize({ width, height: 812 })
    await shareSession(page, staff.jar, adminUrl)
    await page.goto('/zrodla')
    await expectNoSidewaysScroll(page)
    await page.getByRole('link', { name: 'Dodaj dokument' }).click()
    await expect(page).toHaveURL(/\/zrodla\/dodaj$/)
    await page.getByRole('textbox', { name: 'Kod' }).fill(SecureRandom.uuidV7Unsafe())
    await page.getByRole('textbox', { name: 'Skrót' }).fill('PB')
    await page.getByRole('textbox', { name: 'Tytuł' }).fill('Prawo budowlane')
    await page.getByRole('button', { name: 'Zapisz dokument' }).click()
    await expect(page.getByRole('heading', { name: 'Prawo budowlane' })).toBeVisible()
    await expectNoSidewaysScroll(page)
    await page.getByRole('link', { name: 'Dodaj wydanie' }).click()
    await page.getByRole('textbox', { name: 'Nazwa wydania' }).fill('Tekst jednolity')
    await page.getByLabel('Obowiązuje od').fill('2025-03-01')
    await page
      .getByRole('textbox', { name: 'Adres źródła' })
      .fill('https://eli.gov.pl/eli/DU/1994/414/ogl')
    const pdf = await PDFDocument.create()
    pdf.addPage()
    pdf.addPage()
    await page.getByLabel('Plik PDF').setInputFiles({
      name: 'akt.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from(await pdf.save()),
    })
    await expect(page.getByText('Liczba stron: 2')).toBeVisible()
    await page.getByRole('combobox', { name: 'Dostępność' }).click()
    await page.getByRole('option', { name: 'Tylko PDF' }).click()
    await page.getByRole('button', { name: 'Zapisz wydanie' }).click()
    await expect(page.getByRole('heading', { name: 'Tekst jednolity' })).toBeVisible()
    await page.getByRole('button', { name: 'Opublikuj wydanie' }).click()
    await page.getByRole('button', { name: 'Ustaw jako bieżące' }).click()
    await expect(page.getByText('Bieżące wydanie', { exact: true })).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Nazwa wydania' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Otwórz PDF' })).toBeVisible()
    await page.getByRole('checkbox', { name: 'Zezwalaj na pobieranie' }).check()

    const saved = page.waitForResponse(
      response =>
        response.request().method() === 'PUT' &&
        response.url().endsWith('/sharing') &&
        response.ok(),
    )

    await page.getByRole('button', { name: 'Zapisz udostępnianie' }).click()
    await saved
    await expect(page.getByRole('button', { name: 'Zapisz udostępnianie' })).toBeDisabled()
    await page.reload()
    await expect(page.getByRole('checkbox', { name: 'Zezwalaj na pobieranie' })).toBeChecked()
    await expectNoSidewaysScroll(page)
  })
}
