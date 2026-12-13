import { expect, type Page } from '@playwright/test'
import { adminUrl } from '~e2e/environment'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { test } from '~e2e/fixtures/admin/test'
import { shareSession } from '~e2e/fixtures/shared/browser'

const categoryName = 'Proces inwestycyjny i pozwolenie na budowę'

const chooseCategory = async (page: Page) => {
  await page.getByRole('button', { name: 'Kategoria', exact: true }).click()
  await page.getByRole('combobox', { name: 'Szukaj kategorii' }).fill(categoryName)
  await page.getByRole('option', { name: categoryName }).click()
}

const expectNoSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerWidth),
  )

for (const width of [1280, 375]) {
  test(`an editor creates, verifies, publishes and withdraws an oral question at ${width} px`, async ({
    visitor: page,
  }) => {
    const staff = await createStaffAccount(
      'staff',
      'content:edit',
      'content:verify',
      'content:publish',
    )

    const question = `Jak wygląda odbiór robót? ${crypto.randomUUID()}`
    await page.setViewportSize({ width, height: 812 })
    await shareSession(page, staff.jar, adminUrl)

    await page.goto('/tresci/pytania-pisemne')

    if (width === 375) {
      await page.getByRole('button', { name: 'Zwiń lub rozwiń menu' }).click()
    }

    const navigation = page.getByRole('navigation', { name: 'Nawigacja' })
    await expect(
      navigation.getByRole('link', { name: 'Pytania pisemne', exact: true }),
    ).toBeVisible()
    await navigation.getByRole('link', { name: 'Pytania ustne', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Pytania ustne', exact: true })).toBeVisible()
    await chooseCategory(page)
    await expect(page).toHaveURL(/categoryId=/)
    await expectNoSidewaysScroll(page)
    await page.getByRole('link', { name: 'Dodaj pytanie' }).click()
    await expect(
      page.getByRole('heading', { name: 'Dodaj pytanie ustne', exact: true }),
    ).toBeVisible()
    await chooseCategory(page)
    await page.getByRole('textbox', { name: 'Treść pytania' }).fill(question)
    await page
      .getByRole('textbox', { name: 'Opracowanie odpowiedzi' })
      .fill('Odbiór wymaga sporządzenia protokołu.')
    await expectNoSidewaysScroll(page)
    await page.getByRole('button', { name: 'Utwórz wersję roboczą' }).click()
    await expect(page.getByRole('heading', { name: 'Pytanie ustne', exact: true })).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Treść pytania' })).toHaveText(question)

    const updatedAnswer =
      'Odbiór wymaga sporządzenia protokołu. Protokół uzgadniają uczestnicy odbioru.'

    const answer = page.getByRole('textbox', { name: 'Opracowanie odpowiedzi' })
    await answer.click()
    await answer.press('End')
    await answer.pressSequentially(' Protokół uzgadniają uczestnicy odbioru.')
    await expect(answer).toHaveText(updatedAnswer)
    await page.getByRole('button', { name: 'Zapisz wersję roboczą' }).click()
    await expect(page.getByRole('button', { name: 'Zweryfikuj', exact: true })).toBeEnabled()
    await page.getByRole('button', { name: 'Zweryfikuj', exact: true }).click()
    await page
      .getByRole('dialog')
      .getByRole('textbox')
      .fill('Potwierdzono poprawność praktycznej odpowiedzi.')
    await page.getByRole('dialog').getByRole('button', { name: 'Zweryfikuj', exact: true }).click()
    await page.getByRole('button', { name: 'Opublikuj', exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Opublikuj', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Opublikowana wersja' })).toBeVisible()
    await expect(page.getByText(updatedAnswer, { exact: true })).toBeVisible()
    await expectNoSidewaysScroll(page)

    await page.getByRole('button', { name: 'Wycofaj', exact: true }).click()
    await page
      .getByRole('dialog')
      .getByRole('textbox', { name: 'Powód wycofania' })
      .fill('Opracowanie wymaga poprawienia.')
    await page.getByRole('dialog').getByRole('button', { name: 'Wycofaj', exact: true }).click()
    await expect(page.getByText('Opracowanie wymaga poprawienia.', { exact: true })).toBeVisible()
  })
}
