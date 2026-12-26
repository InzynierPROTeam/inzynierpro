import { expect, type Locator, type Page } from '@playwright/test'
import { SecureRandom } from 'effect/crypto'
import { adminUrl } from '~e2e/environment'
import {
  collectMaterialUpdate,
  prepareContentDocument,
  publishQuestion,
  test,
} from '~e2e/fixtures/admin/content'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { onboardLearner } from '~e2e/fixtures/platform/test'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { expectNoSidewaysScroll } from '~e2e/support/admin-content'
import { statusesOn } from '~e2e/support/live-regions'

const createEditorialAccount = () =>
  createStaffAccount(
    'staff',
    'content:edit',
    'content:verify',
    'content:publish',
    'work_items:handle',
  )

const openQuestion = (page: Page, questionId: string) =>
  page.goto(`/tresci/pytania-pisemne/${questionId}`)

const confirmed = (page: Page, message: string) =>
  expect(statusesOn(page).filter({ hasText: message })).toHaveCount(1)

test('publishing a substantive fix gives the learner a material update notice', async ({
  visitor: editorPage,
  learner,
}) => {
  const editor = await createEditorialAccount()
  const source = await prepareContentDocument(7)
  const body = `Kto organizuje proces budowy? ${SecureRandom.uuidV7Unsafe()}`
  const questionId = await publishQuestion(editor.jar, source, body)
  await collectMaterialUpdate(source.pathId)
  await onboardLearner(learner, source.configuration)

  await shareSession(editorPage, editor.jar, adminUrl)
  await learner.goto(`/pisemny/pytanie/${questionId}`)
  await expect(learner.getByText(body)).toBeVisible()
  await learner.getByRole('button', { name: 'Zgłoś błąd' }).click()
  const dialog = learner.getByRole('dialog', { name: 'Zgłoś błąd w pytaniu' })
  await dialog.getByRole('radio', { name: 'Inny problem' }).click()
  const comment = 'Proszę o sprawdzenie rysunku ' + SecureRandom.uuidV7Unsafe()
  await dialog.getByRole('textbox', { name: 'Komentarz' }).fill(comment)
  await dialog.getByRole('button', { name: 'Wyślij zgłoszenie' }).click()
  await expect(learner.getByText('Dziękujemy za zgłoszenie.')).toBeVisible()

  await editorPage.goto(`/zgloszenia?kind=question_issue&status=open&pathId=${source.pathId}`)
  await editorPage.getByRole('link', { name: /Błąd w pytaniu/ }).click()
  await expect(editorPage.getByText(comment)).toBeVisible()
  await editorPage.getByRole('button', { name: 'Popraw pytanie' }).click()

  await editorPage.getByRole('button', { name: 'Dodaj powiązanie' }).click()
  const reference = editorPage.getByRole('group', { name: 'Powiązanie 1' })
  await reference.getByRole('button', { name: 'Dokument', exact: true }).click()
  await editorPage.getByRole('combobox', { name: 'Szukaj dokumentu' }).fill('PB')
  await editorPage
    .getByRole('option')
    .filter({ has: editorPage.getByText('PB', { exact: true }) })
    .click()
  await reference.getByRole('button', { name: 'Jednostka redakcyjna' }).click()
  const picker = editorPage.getByRole('dialog', { name: 'Wybierz jednostkę redakcyjną' })
  await picker.getByRole('button', { name: 'Spis treści' }).click()
  await editorPage
    .getByRole('navigation', { name: 'Spis treści' })
    .getByRole('button', { name: /^Art\. 18\./ })
    .click()
  const citedUnit = picker.locator('[id="jednostka-art:18/ust:1"]')
  await citedUnit.getByText(/^Do obowiązków inwestora/).click()
  await expect(citedUnit).toHaveAttribute('data-highlighted', 'true')
  await picker.getByRole('button', { name: 'Wybierz art. 18 ust. 1' }).click()
  await expect(picker).toBeHidden()
  await editorPage.getByRole('radio', { name: 'Odpowiedź 2 jest poprawna' }).click()
  await editorPage.getByRole('button', { name: 'Zapisz wersję roboczą' }).click()
  await confirmed(editorPage, 'Zapisano.')

  await editorPage.getByRole('button', { name: 'Zweryfikuj' }).click()
  const verification = editorPage.getByRole('dialog')
  await verification
    .getByRole('textbox', { name: 'PB · art. 18 ust. 1' })
    .fill('Przepis wskazuje inwestora.')
  await verification.getByRole('button', { name: 'Zweryfikuj' }).click()
  await confirmed(editorPage, 'Zweryfikowano.')

  await editorPage.getByRole('button', { name: 'Opublikuj' }).click()
  const publication = editorPage.getByRole('dialog')
  await expect(publication).toContainText('to raczej zmiana merytoryczna')
  await publication.getByRole('radio', { name: /Zmiana merytoryczna/ }).click()
  await publication.getByRole('button', { name: 'Opublikuj' }).click()
  const closure = editorPage.getByRole('dialog', { name: 'Zamknij zadanie' })
  await expect(closure).toContainText('Rewizja rozwiązująca zgłoszenie')
  const reply = 'Poprawiliśmy odpowiedź i uzupełniliśmy podstawę prawną.'
  await closure.getByRole('textbox', { name: 'Odpowiedź po polsku' }).fill(reply)
  await closure.getByRole('button', { name: 'Zapisz', exact: true }).click()
  await expect(closure).toBeHidden()
  await expect(editorPage.getByText(/Rewizja rozwiązująca zgłoszenie/)).toBeVisible()
  await learner.goto('/profil/zgloszenia')
  const reports = learner.getByRole('region', { name: 'Moje zgłoszenia' })
  await expect(reports).toContainText('Rozwiązane')
  await expect(reports).toContainText(reply)

  await collectMaterialUpdate(source.pathId)
  await learner.goto('/start')
  await learner.getByRole('button', { name: /^Powiadomienia/ }).click()
  await learner
    .getByRole('list', { name: 'Lista powiadomień' })
    .getByRole('listitem')
    .filter({ hasText: 'Aktualizacja materiału' })
    .getByRole('button', { name: 'Zobacz zmiany' })
    .click()

  const changes = learner.getByRole('region', { name: 'Pytania pisemne' })
  await expect(changes.getByRole('link', { name: /Zaktualizowane/ })).toContainText(body)
})

test('withdrawing a question removes it from a new session', async ({
  visitor: editorPage,
  learner,
}) => {
  const editor = await createEditorialAccount()
  const source = await prepareContentDocument(9)
  const withdrawnBody = `Kto ustanawia inspektora nadzoru? ${SecureRandom.uuidV7Unsafe()}`
  const keptBody = `Kto sporządza projekt budowlany? ${SecureRandom.uuidV7Unsafe()}`
  const questionId = await publishQuestion(editor.jar, source, withdrawnBody)
  await publishQuestion(editor.jar, source, keptBody)
  await onboardLearner(learner, source.configuration)

  await learner.goto('/pisemny')
  const category = learner.getByRole('link', { name: new RegExp(source.title) })
  await expect(category).toContainText('0 / 2')

  await shareSession(editorPage, editor.jar, adminUrl)
  await openQuestion(editorPage, questionId)
  await editorPage.getByRole('button', { name: 'Wycofaj' }).click()
  const withdrawal = editorPage.getByRole('dialog')
  await withdrawal.getByRole('textbox', { name: 'Powód wycofania' }).fill('Przepis uchylony.')
  await withdrawal.getByRole('button', { name: 'Wycofaj' }).click()
  await confirmed(editorPage, 'Wycofano wersję.')

  await learner.reload()
  await expect(category).toContainText('0 / 1')
  await category.click()
  await expect(learner.getByRole('heading', { level: 1, name: 'TEST', exact: true })).toBeVisible()
  await learner.getByRole('link', { name: 'Zacznij naukę' }).click()
  await learner.getByRole('button', { name: 'Zacznij sesję' }).click()

  await expect(learner.getByRole('heading', { level: 1, name: 'Pytanie 1 z 1' })).toBeVisible()
  await expect(learner.getByText(keptBody)).toBeVisible()
  await expect(learner.getByText(withdrawnBody)).toBeHidden()
})

const publishDraft = async (page: Page, change?: RegExp) => {
  await page.getByRole('button', { name: 'Zweryfikuj', exact: true }).click()
  const verification = page.getByRole('dialog')
  await verification.getByRole('textbox').fill('Ocena ekspercka.')
  await verification.getByRole('button', { name: 'Zweryfikuj', exact: true }).click()
  await expect(verification).toBeHidden()

  await page.getByRole('button', { name: 'Opublikuj', exact: true }).click()
  const publication = page.getByRole('dialog')

  if (change) {
    await publication.getByRole('radio', { name: change }).click()
  } else {
    await expect(publication).toContainText('Obecna wersja jest wycofana')
    await expect(publication.getByRole('radio')).toHaveCount(0)
  }

  await publication.getByRole('button', { name: 'Opublikuj', exact: true }).click()
  await expect(publication).toBeHidden()
}

const withdraw = async (page: Page, scope: Locator) => {
  await scope.getByRole('button', { name: 'Wycofaj', exact: true }).click()
  const withdrawal = page.getByRole('dialog')
  await withdrawal.getByRole('textbox', { name: 'Powód wycofania' }).fill('Przepis uchylony.')
  await withdrawal.getByRole('button', { name: 'Wycofaj', exact: true }).click()
  await expect(withdrawal).toBeHidden()
}

test('an earlier version is withdrawn and the fix of a withdrawn one is substantive', async ({
  visitor: page,
}) => {
  const editor = await createEditorialAccount()
  const source = await prepareContentDocument(7)
  const body = `Kto prowadzi dziennik budowy? ${SecureRandom.uuidV7Unsafe()}`
  const questionId = await publishQuestion(editor.jar, source, body)

  await shareSession(page, editor.jar, adminUrl)
  await openQuestion(page, questionId)
  await page.getByRole('button', { name: 'Edytuj' }).click()
  await publishDraft(page, /Zmiana kosmetyczna/)

  const comparison = page.getByRole('region', { name: 'Porównanie wersji' })
  await comparison.getByRole('combobox', { name: 'Pierwsza wersja' }).click()
  await page.getByRole('option', { name: /· Pierwsza wersja ·/ }).click()
  await comparison.getByRole('combobox', { name: 'Druga wersja' }).click()
  await page.getByRole('option', { name: /· Zmiana kosmetyczna ·/ }).click()
  await expect(comparison.getByRole('button', { name: 'Wycofaj', exact: true })).toHaveCount(1)
  await withdraw(page, comparison)
  await expect(comparison).toContainText('Przepis uchylony.')
  await page.setViewportSize({ width: 375, height: 812 })
  await expectNoSidewaysScroll(page)
  await page.setViewportSize({ width: 1280, height: 720 })

  const published = page.getByRole('region', { name: 'Opublikowana wersja' })
  await expect(published.getByText('Przepis uchylony.')).toBeHidden()
  await withdraw(page, published)
  await expect(published).toContainText('Przepis uchylony.')

  await page.getByRole('button', { name: 'Edytuj' }).click()
  await publishDraft(page)
  await expect(published).not.toContainText('Przepis uchylony.')
})
