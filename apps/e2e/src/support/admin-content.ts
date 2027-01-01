import { expect, type Page } from '@playwright/test'

export const chooseCategory = async (page: Page, name: string) => {
  await page.getByRole('button', { name: 'Kategoria', exact: true }).click()
  await page.getByRole('combobox', { name: 'Szukaj kategorii' }).fill(name)
  await page.getByRole('option', { name }).click()
}

const classificationChoice = /^(Trudność|Ważność|Wymaga )/

export const classifyNewQuestion = async (page: Page) => {
  const choices = page.getByRole('combobox', { name: classificationChoice })
  await expect(page.getByRole('combobox', { name: /^Ważność/ }).first()).toBeVisible()

  for (const choice of await choices.all()) {
    await choice.click()
    await page.getByRole('option').nth(1).click()
  }
}

export const verifyOralDraft = async (page: Page, noChecksReason?: string) => {
  await page.getByRole('button', { name: 'Zweryfikuj', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog
    .getByRole('textbox', { name: 'Uzasadnienie oceny eksperckiej' })
    .fill('Potwierdzono poprawność praktycznej odpowiedzi.')

  if (noChecksReason) {
    await dialog
      .getByRole('textbox', { name: 'Jeśli pytanie nie ma sprawdzeń, wyjaśnij dlaczego' })
      .fill(noChecksReason)
  }

  await dialog.getByRole('button', { name: 'Zweryfikuj', exact: true }).click()
  await expect(dialog).toHaveCount(0)
}

export const expectNoSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerWidth),
  )
