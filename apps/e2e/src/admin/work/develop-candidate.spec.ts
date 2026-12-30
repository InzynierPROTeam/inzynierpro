import { expect } from '@playwright/test'
import { adminUrl } from '~e2e/environment'
import { prepareContentDocument, test } from '~e2e/fixtures/admin/content'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { onboardLearner } from '~e2e/fixtures/platform/test'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { chooseCategory } from '~e2e/support/admin-content'

test('a candidate prefills both editors and links the new oral question in history', async ({
  visitor: editor,
  learner,
}) => {
  const source = await prepareContentDocument(6)
  await onboardLearner(learner, source.configuration)
  await learner.goto('/profil')
  await learner.getByRole('link', { name: 'Zgłoś pytania z egzaminu' }).click()
  const wording = 'Jak przebiega odbiór robót zanikających?'
  await learner.getByRole('radio', { name: 'Egzamin ustny' }).click()
  await learner.getByRole('textbox', { name: 'Treść pytania' }).fill(wording)
  await learner.getByRole('radio', { name: 'Pamiętam dosłownie' }).click()
  await learner.getByRole('button', { name: 'Wyślij pytania' }).click()
  await expect(learner.getByText('Dziękujemy za przesłanie pytań.')).toBeVisible()

  const staff = await createStaffAccount('staff', 'work_items:handle', 'content:edit')
  await shareSession(editor, staff.jar, adminUrl)
  await editor.goto(`/zgloszenia?kind=recalled_questions&pathId=${source.pathId}`)
  await editor.getByRole('link', { name: /Pytania z egzaminu/ }).click()
  await expect(editor.getByText(wording)).toBeVisible()
  await editor.getByRole('button', { name: 'Kandydat' }).click()
  await editor.getByRole('link', { name: 'Treść pytania', exact: true }).click()
  await expect(editor.getByText(wording, { exact: true })).toBeVisible()
  await editor.getByRole('link', { name: 'Zgłoszenie', exact: true }).click()
  await editor.getByRole('link', { name: 'Pytanie pisemne', exact: true }).click()
  await expect(editor.getByRole('textbox', { name: 'Treść pytania' })).toHaveValue(wording)
  await editor.goBack()
  await editor.getByRole('link', { name: 'Pytanie ustne', exact: true }).click()
  await expect(editor.getByRole('textbox', { name: 'Treść pytania' })).toHaveText(wording)
  await chooseCategory(editor, 'Proces inwestycyjny i pozwolenie na budowę')
  await editor
    .getByRole('textbox', { name: 'Opracowanie odpowiedzi' })
    .fill('Należy sporządzić protokół.')
  await editor.getByRole('button', { name: 'Utwórz wersję roboczą' }).click()
  await expect(editor.getByRole('heading', { name: 'Pytanie ustne', exact: true })).toBeVisible()
  await editor.goBack()
  await editor
    .getByRole('listitem')
    .filter({ hasText: 'Utworzono pytanie' })
    .getByRole('link')
    .click()
  await expect(editor.getByRole('textbox', { name: 'Treść pytania' })).toHaveText(wording)
})
