import { expect, type Page } from '@playwright/test'
import { SecureRandom } from 'effect/crypto'
import { adminUrl } from '~e2e/environment'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { test } from '~e2e/fixtures/admin/test'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { chooseCategory, expectNoSidewaysScroll } from '~e2e/support/admin-content'

const categoryName = 'Proces inwestycyjny i pozwolenie na budowę'

const publishOralDraft = async (page: Page, changeKind?: string) => {
  await page.getByRole('button', { name: 'Zweryfikuj', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('textbox')
    .fill('Potwierdzono poprawność praktycznej odpowiedzi.')
  await page.getByRole('dialog').getByRole('button', { name: 'Zweryfikuj', exact: true }).click()
  await page.getByRole('button', { name: 'Opublikuj', exact: true }).click()

  if (changeKind) {
    await page.getByRole('dialog').getByRole('radio', { name: changeKind }).click()
  }

  await page.getByRole('dialog').getByRole('button', { name: 'Opublikuj', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

const publishCheck = async (page: Page) => {
  const checks = page.getByRole('region', { name: 'Pytania sprawdzające' })
  await checks.getByRole('button', { name: 'Opublikuj', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Opublikuj', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

for (const width of [1280, 375]) {
  test(`a team member keeps a knowledge check approved at ${width} px`, async ({
    visitor: page,
  }) => {
    const staff = await createStaffAccount(
      'staff',
      'content:edit',
      'content:verify',
      'content:publish',
    )

    const marker = SecureRandom.uuidV7Unsafe()
    const prompt = `Protokół odbioru jest wymagany. ${marker}`
    const revisedPrompt = `Protokół odbioru jest zawsze wymagany. ${marker}`
    await page.setViewportSize({ width, height: 812 })
    await shareSession(page, staff.jar, adminUrl)

    await page.goto('/tresci/pytania-ustne/dodaj')
    await chooseCategory(page, categoryName)
    await page
      .getByRole('textbox', { name: 'Treść pytania' })
      .fill(`Jak przebiega odbiór? ${marker}`)
    await page
      .getByRole('textbox', { name: 'Opracowanie odpowiedzi' })
      .fill('Odbiór wymaga sporządzenia protokołu.')
    await page.getByRole('button', { name: 'Utwórz wersję roboczą' }).click()
    await publishOralDraft(page)

    const checks = page.getByRole('region', { name: 'Pytania sprawdzające' })
    await checks.getByRole('link', { name: 'Dodaj pytanie sprawdzające' }).click()
    await expect(
      page.getByRole('heading', { name: 'Dodaj pytanie sprawdzające', exact: true }),
    ).toBeVisible()
    await page.getByRole('radio', { name: 'Prawda czy fałsz' }).click()
    await page.getByRole('textbox', { name: 'Polecenie' }).fill(prompt)
    await page.getByRole('radio', { name: 'Prawda', exact: true }).click()
    await page.getByRole('textbox', { name: 'Wyjaśnienie' }).fill('Protokół potwierdza odbiór.')
    await expectNoSidewaysScroll(page)
    await page.getByRole('button', { name: 'Utwórz wersję roboczą' }).click()

    await publishCheck(page)
    await expect(checks.getByRole('button', { name: 'Wycofaj', exact: true })).toBeVisible()
    await expectNoSidewaysScroll(page)

    await page.getByRole('button', { name: 'Otwórz wersję roboczą' }).click()
    const answer = page.getByRole('textbox', { name: 'Opracowanie odpowiedzi' })
    await answer.click()
    await answer.press('End')
    await answer.pressSequentially(' Protokół podpisują uczestnicy.')
    await page.getByRole('button', { name: 'Zapisz wersję roboczą' }).click()
    await expect(page.getByRole('button', { name: 'Zweryfikuj', exact: true })).toBeEnabled()
    await publishOralDraft(page, 'Zmiana merytoryczna')
    await expect(checks.getByText('Do ponownego zatwierdzenia', { exact: true })).toBeVisible()

    await page.goto('/tresci/pytania-sprawdzajace?reapproval=required')
    await expect(
      page.getByRole('heading', { name: 'Pytania sprawdzające', exact: true }),
    ).toBeVisible()
    await expectNoSidewaysScroll(page)
    await page.getByRole('link', { name: prompt }).click()

    await checks.getByRole('button', { name: 'Zatwierdź bez zmian' }).click()
    await expect(checks.getByText('Do ponownego zatwierdzenia', { exact: true })).toBeHidden()

    await checks.getByRole('button', { name: 'Edytuj', exact: true }).click()
    await checks.getByRole('textbox', { name: 'Polecenie' }).fill(revisedPrompt)
    await checks.getByRole('button', { name: 'Zapisz wersję roboczą' }).click()
    await expect(checks.getByRole('button', { name: 'Opublikuj', exact: true })).toBeEnabled()
    await expectNoSidewaysScroll(page)
    await publishCheck(page)
    await expect(checks.getByText(revisedPrompt, { exact: true })).toBeVisible()

    await checks.getByRole('button', { name: 'Wycofaj', exact: true }).click()
    await page
      .getByRole('dialog')
      .getByRole('textbox', { name: 'Powód wycofania' })
      .fill('Pytanie wymaga poprawienia.')
    await page.getByRole('dialog').getByRole('button', { name: 'Wycofaj', exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(checks.getByText('Pytanie wymaga poprawienia.', { exact: true })).toBeVisible()
    await expectNoSidewaysScroll(page)
  })
}
