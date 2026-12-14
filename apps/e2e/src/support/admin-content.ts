import { expect, type Page } from '@playwright/test'

export const chooseCategory = async (page: Page, name: string) => {
  await page.getByRole('button', { name: 'Kategoria', exact: true }).click()
  await page.getByRole('combobox', { name: 'Szukaj kategorii' }).fill(name)
  await page.getByRole('option', { name }).click()
}

export const expectNoSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerWidth),
  )
