import { expect } from '@playwright/test'
import { adminUrl } from '~e2e/environment'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { test } from '~e2e/fixtures/admin/test'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { expectNoSidewaysScroll } from '~e2e/support/admin-content'

test('a source manager reviews and publishes an ELI edition', async ({ visitor: page }) => {
  const staff = await createStaffAccount('staff', 'sources:manage', 'work_items:handle')
  await shareSession(page, staff.jar, adminUrl)
  await page.goto('/zrodla')
  await page.getByRole('link', { name: 'Dodaj z ELI' }).click()
  await expect(page.getByRole('heading', { name: 'Dodaj z ELI' })).toBeVisible()

  const input = page.getByRole('textbox', { name: 'Link lub identyfikator ELI' })
  await input.fill('https://eli.gov.pl/eli/DU/2025/418/tj')
  await page.getByRole('button', { name: 'Rozpocznij import' }).click()
  await expect(page.getByText('Import aktu DU/2025/418 zakończony.')).toBeVisible()
  await page.reload()
  await page.getByRole('link', { name: 'Otwórz wydanie' }).click()
  await expect(page.getByRole('heading', { name: 'Dz.U. 2025 poz. 418' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Otwórz PDF' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Opublikuj wydanie' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Przegląd wydania' }).click()
  await expect(page.getByRole('heading', { name: 'Zgłoszenia' })).toBeVisible()
  await page.getByRole('link', { name: 'Przegląd wydania' }).click()
  await expect(page.getByRole('heading', { name: 'Przegląd wydania' })).toBeVisible()

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 812 })
    await expectNoSidewaysScroll(page)
    await expect(page.getByRole('button', { name: 'Opublikuj wydanie' })).toBeEnabled()
  }

  await page.getByRole('button', { name: 'Opublikuj wydanie' }).click()
  await expect(page.getByText(/Przegląd wydania · Rozwiązane/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Opublikuj wydanie' })).toHaveCount(0)
})

test('a source manager builds a syllabus edition and sees missing official HTML', async ({
  visitor: page,
}) => {
  const staff = await createStaffAccount('staff', 'sources:manage', 'work_items:handle')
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
  await page.getByRole('link', { name: 'Przegląd wydania' }).click()
  await expect(page.getByRole('heading', { name: 'Zgłoszenia' })).toBeVisible()
  await page.getByRole('link', { name: 'Przegląd wydania' }).click()
  await expect(page.getByRole('heading', { name: 'Przegląd wydania' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Opublikuj wydanie' })).toBeDisabled()
  const reviewUrl = page.url()
  await expect(page.getByText('Akty zmieniające (1)')).toBeVisible()
  await expectNoSidewaysScroll(page)
  await page.getByRole('link', { name: 'Otwórz edytor drzewa' }).click()
  await expect(
    page.getByRole('heading', { name: 'tekst ujednolicony wg wykazu, stan na 2026-01-01' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Odrzuć szkic' }).click()
  const discarding = page.getByRole('dialog', { name: 'Odrzucić szkic wydania?' })
  await expect(discarding.getByText(/zadanie przeglądu zamknięte/)).toBeVisible()
  await discarding.getByRole('button', { name: 'Odrzuć szkic' }).click()
  await expect(page.getByText('Szkic wydania został odrzucony.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Dodaj wydanie' })).toBeVisible()

  const reviewRequests: string[] = []

  page.on('request', request => {
    if (request.url().endsWith('/edition-review')) {
      reviewRequests.push(request.url())
    }
  })
  await page.goto(reviewUrl)
  await expect(page.getByText('Szkic tego wydania został odrzucony.')).toBeVisible()
  await page.waitForLoadState('networkidle')
  expect(reviewRequests).toEqual([])

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 812 })
    await expectNoSidewaysScroll(page)
  }
})
