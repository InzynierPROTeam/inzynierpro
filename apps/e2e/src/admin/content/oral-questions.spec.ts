import { expect } from '@playwright/test'
import { SecureRandom } from 'effect/crypto'
import { adminUrl } from '~e2e/environment'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { test } from '~e2e/fixtures/admin/test'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { chooseCategory, expectNoSidewaysScroll } from '~e2e/support/admin-content'

const categoryName = 'Proces inwestycyjny i pozwolenie na budowę'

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

    const question = `Jak wygląda odbiór robót? ${SecureRandom.uuidV7Unsafe()}`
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
    await chooseCategory(page, categoryName)
    await expect(page).toHaveURL(/categoryId=/)
    await expectNoSidewaysScroll(page)
    await page.getByRole('link', { name: 'Dodaj pytanie' }).click()
    await expect(
      page.getByRole('heading', { name: 'Dodaj pytanie ustne', exact: true }),
    ).toBeVisible()
    await chooseCategory(page, categoryName)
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
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('main')).toContainText('Opracowanie wymaga poprawienia.')
  })
}
