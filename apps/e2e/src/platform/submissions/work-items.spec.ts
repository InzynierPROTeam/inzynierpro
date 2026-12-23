import { expect } from '@playwright/test'
import { SecureRandom } from 'effect/crypto'
import { adminUrl } from '~e2e/environment'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { technicalConfiguration, test } from '~e2e/fixtures/platform/test'
import { shareSession, useOwnClientAddress } from '~e2e/fixtures/shared/browser'
import { toastsOn } from '~e2e/support/live-regions'

const technicalConditions = 'Warunki techniczne'
const pathName = 'Konstrukcyjno-budowlana — projektowanie w ograniczonym zakresie'

test.use({
  pathConfiguration: {
    ...technicalConfiguration,
    qualificationKindId: '70000000-0000-7000-8000-000000000002',
    qualificationScopeId: '80000000-0000-7000-8000-000000000002',
  },
})

test('an editor takes a question issue and the learner receives the reply', async ({
  onboarded: { page },
  browser,
}) => {
  await page.goto('/pisemny')
  await page.getByRole('link', { name: new RegExp(technicalConditions) }).click()
  await page.getByRole('link', { name: 'Zacznij naukę' }).click()
  await page.getByRole('button', { name: 'Zacznij sesję' }).click()
  await expect(page.getByRole('heading', { level: 1, name: /^Pytanie 1 z \d+$/ })).toBeVisible()

  await page
    .getByRole('radiogroup', { name: 'Wybierz odpowiedź' })
    .getByRole('radio')
    .first()
    .click()
  await page.getByRole('button', { name: 'Sprawdź' }).click()

  await page.getByRole('button', { name: 'Opcje sesji' }).click()
  await page.getByRole('menuitem', { name: 'Zgłoś błąd' }).click()
  const dialog = page.getByRole('dialog', { name: 'Zgłoś błąd w pytaniu' })
  await dialog.getByRole('radio', { name: 'Inny problem' }).click()
  const comment = 'Proszę o sprawdzenie rysunku ' + SecureRandom.uuidV7Unsafe()
  await dialog.getByRole('textbox', { name: 'Komentarz' }).fill(comment)
  await dialog.getByRole('button', { name: 'Wyślij zgłoszenie' }).click()
  await expect(toastsOn(page).getByText('Dziękujemy za zgłoszenie.')).toBeVisible()
  const editor = await createStaffAccount('staff', 'work_items:handle')
  const context = await browser.newContext({ baseURL: adminUrl })
  const admin = await context.newPage()
  await useOwnClientAddress(admin)
  await shareSession(admin, editor.jar, adminUrl)
  await admin.goto(
    '/zgloszenia?kind=question_issue&status=open&sortBy=createdAt&sortDirection=desc',
  )
  await admin.getByRole('button', { name: 'Ścieżka', exact: true }).click()
  await admin.getByRole('combobox', { name: 'Szukaj ścieżki' }).fill(pathName)
  await admin.getByRole('option', { name: pathName, exact: true }).click()
  await expect(admin).toHaveURL(/pathId=/)
  await admin.reload()
  await admin
    .getByRole('row')
    .filter({ hasText: 'Błąd w pytaniu' })
    .getByRole('link', { name: /Błąd w pytaniu/ })
    .click()
  await expect(admin.getByText(comment)).toBeVisible()
  await admin.getByRole('button', { name: 'Przypisz do mnie' }).click()
  await expect(admin.getByRole('button', { name: 'Przypisz do mnie' })).toBeHidden()
  await admin.getByRole('button', { name: 'Opcje zadania' }).click()
  await admin.getByRole('menuitem', { name: 'Zamknij zadanie' }).click()
  const reply = 'Rysunek został poprawiony.'
  await admin.getByRole('textbox', { name: 'Odpowiedź po polsku' }).fill(reply)
  await admin.getByRole('button', { name: 'Zapisz', exact: true }).click()
  await expect(admin.getByText('Rozwiązane', { exact: false }).first()).toBeVisible()
  await admin.getByRole('button', { name: 'Opcje zadania' }).click()
  await expect(admin.getByRole('menuitem', { name: 'Otwórz ponownie' })).toBeVisible()
  await context.close()
  await page.goto('/profil/zgloszenia')
  const reports = page.getByRole('region', { name: 'Moje zgłoszenia' })
  await expect(reports).toContainText('Rozwiązane')
  await expect(reports).toContainText(reply)
  await page.getByRole('button', { name: /^Powiadomienia/ }).click()
  await expect(page.getByRole('list', { name: 'Lista powiadomień' })).toContainText(reply)
})
