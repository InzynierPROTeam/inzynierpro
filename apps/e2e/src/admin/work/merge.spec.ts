import { expect } from '@playwright/test'
import { adminUrl } from '~e2e/environment'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { test } from '~e2e/fixtures/admin/test'
import { shareSession } from '~e2e/fixtures/shared/browser'

test('an editor merges two tasks and follows the destination', async ({ visitor: page }) => {
  const editor = await createStaffAccount('staff', 'work_items:handle')
  await shareSession(page, editor.jar, adminUrl)

  const create = async (title: string) => {
    await page.goto('/zgloszenia/dodaj')
    await page.getByRole('textbox', { name: 'Tytuł' }).fill(title)
    await page.getByRole('combobox', { name: 'Priorytet' }).click()
    await page.getByRole('option', { name: 'Pilny' }).click()
    const questions = page.getByRole('combobox', { name: 'Powiązane pytania' })
    await questions.click()
    const option = page.getByRole('option').first()
    await option.click()
    await questions.press('Escape')
    await page.getByRole('button', { name: /^Usuń / }).click()
    await questions.fill('a')
    await option.click()
    await questions.press('Escape')
    await page.getByRole('button', { name: 'Utwórz zadanie' }).click()
    await expect(page.getByRole('heading', { name: title })).toBeVisible()

    await expect(page.getByRole('combobox', { name: 'Priorytet' })).toContainText('Pilny')

    await expect(page.getByRole('heading', { name: 'Powiązane pytania' })).toBeVisible()

    const copy = page.getByRole('button', { name: 'Kopiuj identyfikator' })
    await expect(copy).toBeVisible()
    await expect(copy).toHaveText('')

    const preview = page
      .getByRole('region', { name: 'Powiązane pytania' })
      .getByRole('button')
      .first()

    await expect(preview).toHaveAttribute('aria-expanded', 'false')
    await preview.click()
    await expect(preview).toHaveAttribute('aria-expanded', 'true')
    await preview.click()
    await expect(preview).toHaveAttribute('aria-expanded', 'false')

    return new URL(page.url()).pathname.split('/').at(-1) ?? ''
  }

  const target = await create('Kontrola przepisów')
  await create('Kontrola ustawy')
  await page.getByRole('button', { name: 'Opcje zadania' }).click()
  await page.getByRole('menuitem', { name: 'Scal zadania' }).click()
  await page.getByRole('textbox', { name: 'Identyfikator zadania docelowego' }).fill(target)
  await page.getByRole('button', { name: 'Potwierdź' }).click()
  await page.getByRole('link', { name: 'Zadanie docelowe' }).click()
  await expect(page.getByRole('heading', { name: 'Kontrola przepisów' })).toBeVisible()
  await expect(page.getByText('Scalone', { exact: true })).toBeVisible()
})
