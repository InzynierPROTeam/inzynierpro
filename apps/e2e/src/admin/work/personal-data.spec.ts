import { expect, type Page } from '@playwright/test'
import { Schema } from 'effect'
import { adminUrl, apiUrl } from '~e2e/environment'
import { test } from '~e2e/fixtures/admin/content'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { onboardLearner, technicalConfiguration } from '~e2e/fixtures/platform/test'
import { runApiScript } from '~e2e/fixtures/shared/api-script'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { toastsOn } from '~e2e/support/live-regions'

const sendIdea = async (learner: Page, text: string) => {
  await learner.goto('/ranking')
  await learner.getByRole('button', { name: 'Menu konta' }).click()
  await learner.getByRole('menuitem', { name: 'Zgłoś problem lub pomysł' }).click()

  const dialog = learner.getByRole('dialog', { name: 'Zgłoś problem lub pomysł' })
  await dialog.getByRole('radio', { name: 'Pomysł' }).click()
  await dialog.getByRole('textbox', { name: 'Opis' }).fill(text)

  const sent = learner.waitForResponse(response => response.request().method() === 'POST')
  await dialog.getByRole('button', { name: 'Wyślij zgłoszenie' }).click()

  const { id } = Schema.decodeUnknownSync(Schema.Struct({ id: Schema.String }))(
    await (await sent).json(),
  )

  await expect(dialog).toBeHidden()

  return id
}

test('an editor redacts a detached report and checks the texts of a deleted account', async ({
  visitor: editor,
  learner,
}) => {
  const text = 'Proszę o kontakt pod numerem 600 100 200.'
  await onboardLearner(learner, technicalConfiguration)
  const reportId = await sendIdea(learner, text)

  const staff = await createStaffAccount('staff', 'work_items:handle')
  await shareSession(editor, staff.jar, adminUrl)
  await editor.goto(`/zgloszenia?sourceId=${reportId}`)
  await editor.getByRole('link', { name: /Problem z aplikacją/ }).click()

  const submission = editor.getByRole('article')
  await submission.getByRole('button', { name: 'Opcje zgłoszenia' }).click()
  await editor.getByRole('menuitem', { name: 'Odłącz i odrzuć' }).click()
  const detach = editor.getByRole('dialog', { name: 'Odłącz i odrzuć' })
  await detach.getByRole('textbox', { name: 'Odpowiedź po polsku' }).fill('Dziękujemy.')
  await detach.getByRole('button', { name: 'Odłącz i odrzuć' }).click()

  await expect(submission.getByText('Odłączone')).toBeVisible()
  await expect(submission.getByText(text)).toBeVisible()
  await expect(submission.getByRole('button', { name: 'Opcje zgłoszenia' })).toBeHidden()
  await expect(submission.getByRole('button', { name: 'Opcje tekstu' })).toBeVisible()

  const session = await learner.request.get(`${apiUrl}/api/v1/auth/get-session`)

  const { user } = Schema.decodeUnknownSync(
    Schema.Struct({ user: Schema.Struct({ id: Schema.String }) }),
  )(await session.json())

  await learner.goto('/profil')
  await learner.getByRole('link', { name: 'Usuń konto' }).click()
  await learner.getByRole('main').getByRole('button', { name: 'Usuń konto' }).click()
  await expect(toastsOn(learner).getByText('Konto zostało usunięte.')).toBeVisible()

  await runApiScript('CleanUpAccount', user.id)

  await editor.goto(`/zgloszenia?kind=personal_data_check&sourceId=${reportId}`)
  await editor.getByRole('link', { name: /Sprawdzenie danych osobowych/ }).click()

  await expect(
    editor.getByRole('heading', { level: 1, name: 'Sprawdzenie danych osobowych' }),
  ).toBeVisible()
  await expect(submission.getByText(text)).toBeVisible()
  await expect(submission.getByText('Odłączone')).toBeHidden()

  await submission.getByRole('button', { name: 'Opcje tekstu' }).click()
  await editor.getByRole('menuitem', { name: 'Ukryj dane' }).click()
  await editor.getByRole('button', { name: 'Potwierdź' }).click()
  await expect(submission.getByText('Dane ukryte')).toBeVisible()
  await editor.getByRole('button', { name: 'Pokaż oryginał' }).click()
  const original = editor.getByRole('dialog', { name: 'Pokaż oryginał' })
  await original.getByRole('button', { name: 'Pokaż oryginał' }).click()
  await expect(original.getByText(text)).toBeVisible()
  await expect(original.getByRole('button', { name: 'Przywróć' })).toBeVisible()
  await editor.keyboard.press('Escape')

  await editor.getByRole('button', { name: 'Opcje zadania' }).click()
  await expect(editor.getByRole('menuitem', { name: 'Scal zadania' })).toBeHidden()
  await editor.getByRole('menuitem', { name: 'Zamknij zadanie' }).click()
  await editor.getByRole('button', { name: 'Potwierdź' }).click()
  await expect(editor.getByText('Rozwiązane').first()).toBeVisible()
})
