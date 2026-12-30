import { expect, type Page } from '@playwright/test'
import { SecureRandom } from 'effect/crypto'
import { adminUrl } from '~e2e/environment'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { test } from '~e2e/fixtures/admin/test'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { statusesOn } from '~e2e/support/live-regions'

const expectNoSidewaysScroll = async (page: Page) =>
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0)

const documentPicker = (page: Page) =>
  page
    .getByRole('button', { name: 'Dokument', exact: true })
    .and(page.locator('[aria-describedby]'))

const chooseDocument = async (page: Page, abbreviation: string) => {
  await documentPicker(page).click()
  await page.getByRole('combobox', { name: 'Szukaj dokumentu' }).fill(abbreviation)
  await page
    .getByRole('option')
    .filter({ has: page.getByText(abbreviation, { exact: true }) })
    .click()
}

const fillDraft = async (page: Page, body: string) => {
  await page.getByRole('textbox', { name: 'Treść pytania' }).fill(body)
  await page.getByRole('textbox', { name: 'Odpowiedź 1', exact: true }).fill('Inwestor')
  await page.getByRole('textbox', { name: 'Odpowiedź 2', exact: true }).fill('Projektant')
  await page.getByRole('textbox', { name: 'Odpowiedź 3', exact: true }).fill('Kierownik budowy')
  await page.getByRole('textbox', { name: 'Wyjaśnienie' }).fill('Uzasadnienie odpowiedzi.')
}

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 375, height: 812 },
]) {
  test(`an editor drafts, edits and discards a written question at ${viewport.width} px`, async ({
    visitor: page,
  }) => {
    const editor = await createStaffAccount('staff', 'content:edit')
    const body = `Kto ustanawia inspektora nadzoru hydroizolacyjnego? ${SecureRandom.uuidV7Unsafe()}`
    await page.setViewportSize(viewport)
    await shareSession(page, editor.jar, adminUrl)

    await page.goto('/tresci/pytania-pisemne')
    await page.getByRole('link', { name: 'Dodaj pytanie' }).click()
    await expect(page.getByRole('heading', { name: 'Nowe pytanie' })).toBeVisible()
    await chooseDocument(page, 'PB')
    await fillDraft(page, body)
    await expectNoSidewaysScroll(page)
    await page.getByRole('button', { name: 'Utwórz wersję roboczą' }).click()

    await expect(page.getByRole('heading', { name: 'Pytanie pisemne' })).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Treść pytania' })).toHaveValue(body)

    await page.getByRole('textbox', { name: 'Treść pytania' }).fill(`${body} Poprawka.`)
    const explanation = page.getByRole('textbox', { name: 'Wyjaśnienie' })
    await explanation.click()
    await explanation.press('End')
    await explanation.pressSequentially(' Dopisek.')
    await page.getByRole('button', { name: 'Zapisz wersję roboczą' }).click()
    await expect(statusesOn(page).filter({ hasText: 'Zapisano.' })).toHaveCount(1)
    await page.reload()
    await expect(page.getByRole('textbox', { name: 'Treść pytania' })).toHaveValue(
      `${body} Poprawka.`,
    )
    await expect(explanation).toHaveText('Uzasadnienie odpowiedzi. Dopisek.')

    const allPaths = page.getByRole('treeitem', { name: 'Wszystkie ścieżki' })
    await expect(allPaths).toHaveAttribute('aria-checked', 'true')

    const specialization = allPaths.getByRole('treeitem', { name: 'Konstrukcyjno-budowlana' })
    await specialization.getByText('Konstrukcyjno-budowlana', { exact: true }).click()
    const kind = specialization.getByRole('treeitem', { name: 'Kierowania robotami' })
    await kind.getByText('Kierowania robotami', { exact: true }).click()
    const path = kind.getByRole('treeitem', { name: 'Bez ograniczeń' })
    await path.click()
    await expect(path).toHaveAttribute('aria-checked', 'false')
    await expect(allPaths).toHaveAttribute('aria-checked', 'mixed')
    await page.getByRole('button', { name: 'Zapisz ścieżki' }).click()
    await expect(page.getByText(/^Usunięto ze ścieżki: /)).toBeVisible()
    await expectNoSidewaysScroll(page)

    await page.getByRole('main').getByRole('link', { name: 'Pytania pisemne', exact: true }).click()
    const search = page.getByRole('searchbox', { name: 'Szukaj w treści pytania' })
    await search.fill('hydroizolacyjjny')
    await expect(page.getByText('Dopasowanie przybliżone').first()).toBeVisible()
    await expect(page.getByRole('link', { name: new RegExp(body.slice(-36)) })).toBeVisible()
    await search.fill(body)
    await expect(page.getByRole('link', { name: `${body} Poprawka.` })).toBeVisible()
    await chooseDocument(page, 'PB')
    await expect(page).toHaveURL(/documentId=/)
    await page.reload()
    await expect(documentPicker(page)).toHaveText('PB')
    await expect(page.getByRole('link', { name: `${body} Poprawka.` })).toBeVisible()
    await expectNoSidewaysScroll(page)
    await page.getByRole('link', { name: `${body} Poprawka.` }).click()

    await page.getByRole('button', { name: 'Odrzuć wersję roboczą' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Odrzuć wersję roboczą' }).click()

    await expect(page).toHaveURL(/\/tresci\/pytania-pisemne(\?.*)?$/)
    await page.getByRole('searchbox', { name: 'Szukaj w treści pytania' }).fill(body)
    await expect(page.getByText('Brak pytań.')).toBeVisible()
  })
}

test('an editor inserts a picture without submitting the question', async ({ visitor: page }) => {
  const editor = await createStaffAccount('staff', 'content:edit')
  await shareSession(page, editor.jar, adminUrl)
  await page.goto('/tresci/pytania-pisemne/dodaj')
  await chooseDocument(page, 'PB')
  await fillDraft(page, 'Pytanie z obrazem')
  await page.getByRole('button', { name: 'Wstaw obraz' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel(/Plik/).setInputFiles({
    name: 'plan.png',
    mimeType: 'image/png',
    buffer: await page.screenshot({ clip: { x: 0, y: 0, width: 32, height: 32 } }),
  })
  await dialog.getByLabel('Tekst alternatywny').fill('Plan budowy')
  await dialog.getByRole('button', { name: 'Wstaw', exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('textbox', { name: 'Treść pytania' })).toHaveValue(
    'Pytanie z obrazem',
  )
  await expect(page.getByRole('img', { name: 'Plan budowy' })).toHaveCount(2)

  await expect(page.getByRole('textbox', { name: 'Odpowiedź 1', exact: true })).toHaveValue(
    'Inwestor',
  )
  await expect(page.getByRole('textbox', { name: 'Wyjaśnienie' })).toContainText(
    'Uzasadnienie odpowiedzi.',
  )
  await page.getByRole('button', { name: 'Utwórz wersję roboczą' }).click()
  await expect(page.getByRole('heading', { name: 'Pytanie pisemne' })).toBeVisible()

  const body = page.getByRole('textbox', { name: 'Treść pytania' })
  await body.fill('Poprawiona treść')
  await page.getByRole('button', { name: 'Edytuj obraz' }).click()
  await dialog.getByLabel('Podpis').fill('Rysunek 1')
  await dialog.getByRole('button', { name: 'Zapisz', exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(body).toHaveValue('Poprawiona treść')
  await expect(page.getByText('Rysunek 1', { exact: true })).toHaveCount(2)
  await page.getByRole('button', { name: 'Zapisz wersję roboczą' }).click()
  await expect(statusesOn(page).filter({ hasText: 'Zapisano.' })).toHaveCount(1)
  await page.reload()
  await expect(page.getByText('Rysunek 1', { exact: true })).toHaveCount(2)
})
