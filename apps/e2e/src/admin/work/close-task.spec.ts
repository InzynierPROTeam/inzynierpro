import { expect, type Page } from '@playwright/test'
import { SecureRandom } from 'effect/crypto'
import { adminUrl } from '~e2e/environment'
import { prepareContentDocument, publishQuestion, test } from '~e2e/fixtures/admin/content'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { statusesOn } from '~e2e/support/live-regions'

const historyOn = (page: Page) => page.getByRole('region', { name: 'Historia' })

const confirmed = (page: Page, message: string) =>
  expect(statusesOn(page).filter({ hasText: message })).toHaveCount(1)

test('dismissing a task without submissions keeps the reason in its history', async ({
  visitor: page,
}) => {
  const editor = await createStaffAccount('staff', 'work_items:handle')
  await shareSession(page, editor.jar, adminUrl)

  await page.goto('/zgloszenia/dodaj')
  await page.getByRole('textbox', { name: 'Tytuł' }).fill('Zadanie do odrzucenia')
  await page.getByRole('button', { name: 'Utwórz zadanie' }).click()
  await expect(page.getByRole('heading', { name: 'Zadanie do odrzucenia' })).toBeVisible()

  await page.getByRole('button', { name: 'Opcje zadania' }).click()
  await page.getByRole('menuitem', { name: 'Zamknij zadanie' }).click()
  const closure = page.getByRole('dialog', { name: 'Zamknij zadanie' })
  await closure.getByRole('combobox', { name: 'Status' }).click()
  await page.getByRole('option', { name: 'Odrzucone' }).click()
  await closure.getByRole('button', { name: 'Zapisz', exact: true }).click()
  await expect(closure.getByText('Wpisz powód.')).toBeVisible()

  const reason = 'To zadanie powtarza wcześniejsze.'
  await closure.getByRole('textbox', { name: 'Powód' }).fill(reason)
  await closure.getByRole('button', { name: 'Zapisz', exact: true }).click()
  await expect(closure).toBeHidden()
  await expect(historyOn(page).getByText(reason)).toBeVisible()
})

test('a fix started from a task records the resolving revision on it', async ({
  visitor: page,
}) => {
  const editor = await createStaffAccount(
    'staff',
    'content:edit',
    'content:verify',
    'content:publish',
    'work_items:handle',
  )

  const source = await prepareContentDocument(8)
  const body = `Kto przechowuje dziennik budowy? ${SecureRandom.uuidV7Unsafe()}`
  await publishQuestion(editor.jar, source, body)
  await shareSession(page, editor.jar, adminUrl)

  await page.goto('/zgloszenia/dodaj')
  await page.getByRole('textbox', { name: 'Tytuł' }).fill('Poprawka pytania')
  const questions = page.getByRole('combobox', { name: 'Powiązane pytania' })
  await questions.fill(body)
  await page.getByRole('option', { name: body }).click()
  await questions.press('Escape')
  await page.getByRole('button', { name: 'Utwórz zadanie' }).click()
  await expect(page.getByRole('heading', { name: 'Poprawka pytania' })).toBeVisible()

  await page.getByRole('button', { name: 'Popraw pytanie' }).click()
  await page.getByRole('radio', { name: 'Odpowiedź 2 jest poprawna' }).click()
  await page.getByRole('button', { name: 'Zapisz wersję roboczą' }).click()
  await confirmed(page, 'Zapisano.')

  await page.getByRole('button', { name: 'Zweryfikuj' }).click()
  const verification = page.getByRole('dialog')
  await verification
    .getByRole('textbox', { name: 'Uzasadnienie oceny eksperckiej' })
    .fill('Ocena ekspercka.')
  await verification.getByRole('button', { name: 'Zweryfikuj' }).click()
  await confirmed(page, 'Zweryfikowano.')

  await page.getByRole('button', { name: 'Opublikuj' }).click()
  const publication = page.getByRole('dialog')
  await publication.getByRole('radio', { name: /Zmiana merytoryczna/ }).click()
  await publication.getByRole('button', { name: 'Opublikuj' }).click()

  const closure = page.getByRole('dialog', { name: 'Zamknij zadanie' })
  await expect(closure).toContainText('Rewizja rozwiązująca zgłoszenie')
  await expect(closure).toContainText('Powód zostanie zapisany w historii zadania.')
  const reason = 'Poprawiliśmy odpowiedź.'
  await closure.getByRole('textbox', { name: 'Powód' }).fill(reason)
  await closure.getByRole('button', { name: 'Zapisz', exact: true }).click()
  await expect(closure).toBeHidden()
  await expect(page.getByText(/Rewizja rozwiązująca zgłoszenie/)).toBeVisible()
  await expect(historyOn(page).getByText(reason)).toBeVisible()
})
