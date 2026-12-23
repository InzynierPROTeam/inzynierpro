import { QualificationPathsResponse } from '@inzpro/api-contracts/modules/preparation/responses'
import { expect } from '@playwright/test'
import { Schema } from 'effect'
import { apiUrl } from '~e2e/environment'
import { smallPathConfiguration, test } from '~e2e/fixtures/platform/test'
import { toastsOn } from '~e2e/support/live-regions'
import { reportUnclearQuestion } from '~e2e/support/question-reports'

const buildingLaw = 'Ustawa z dnia 7 lipca 1994 r. — Prawo budowlane'

const recentExamSession = '90000000-0000-7000-8000-000000000017'

test.use({
  pathConfiguration: { ...smallPathConfiguration, examSessionId: recentExamSession },
  accessScope: 'oral',
})

test.beforeEach(async ({ onboarded: { page } }) => {
  const paths = Schema.decodeUnknownSync(Schema.toCodecJson(QualificationPathsResponse))(
    await (await page.request.get(`${apiUrl}/api/v1/preparation/paths`)).json(),
  )

  const response = await page.request.post(
    `${apiUrl}/api/v1/preparation/paths/${paths.data[0]!.id}/extend`,
  )

  expect(response.ok()).toBe(true)
})

test('after the written exam a learner reports an error, fills part of the survey and sends recalled questions from its last step', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny')
  await page.getByRole('link', { name: new RegExp(buildingLaw) }).click()
  await page.getByRole('link', { name: 'Zacznij naukę' }).click()
  await page.getByRole('button', { name: 'Zacznij sesję' }).click()
  await page
    .getByRole('radiogroup', { name: 'Wybierz odpowiedź' })
    .getByRole('radio')
    .first()
    .click()
  await page.getByRole('button', { name: 'Sprawdź' }).click()
  await page.getByRole('button', { name: 'Opcje sesji' }).click()
  await reportUnclearQuestion(page.getByRole('menuitem', { name: 'Zgłoś błąd' }))

  await page.goto('/profil/zgloszenia')
  const reports = page.getByRole('region', { name: 'Moje zgłoszenia' })
  await expect(reports.getByRole('listitem').filter({ hasText: 'Niejasna treść' })).toBeVisible()

  await page.goto('/start')
  const prompt = page.getByRole('dialog', { name: 'Jak poszedł Ci egzamin pisemny?' })
  await prompt.getByRole('link', { name: 'Wypełnij ankietę' }).click()
  await expect(page).toHaveURL(/\/ankieta-po-egzaminie/)

  const difficulty = page.getByRole('slider', { name: 'Jak trudny był egzamin?' })

  await page.getByRole('radio', { name: 'Jeszcze nie wiem' }).click()
  await page.getByRole('button', { name: 'Dalej' }).click()
  await difficulty.focus()
  await difficulty.press('ArrowRight')
  await difficulty.press('ArrowRight')
  await difficulty.press('ArrowRight')
  await difficulty.press('ArrowRight')
  await expect(difficulty).toHaveValue('4')
  await page.getByRole('button', { name: 'Dalej' }).click()
  await expect(
    page.getByRole('heading', { name: 'Jak bardzo pomogła Ci platforma?' }),
  ).toBeVisible()

  await page.goto('/start')
  await expect(page.getByRole('link', { name: 'Cel dzienny', exact: true })).toBeVisible()
  await expect(prompt).toBeHidden()
  await page.getByRole('link', { name: /Egzamin pisemny za Tobą - wróć do ankiety/ }).click()
  await expect(
    page.getByRole('heading', { name: 'Jak bardzo pomogła Ci platforma?' }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Krok 1', exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Jeszcze nie wiem' })).toBeChecked()
  await page.getByRole('button', { name: 'Dalej' }).click()
  await expect(difficulty).toHaveValue('4')
  await page.getByRole('button', { name: 'Dalej' }).click()
  await page.getByRole('button', { name: 'Pomiń' }).click()
  await page.getByRole('button', { name: 'Pomiń' }).click()
  await page.getByRole('button', { name: 'Zakończ' }).click()
  await expect(page.getByRole('heading', { name: 'Dziękujemy za odpowiedzi!' })).toBeVisible()
  await page.getByRole('link', { name: 'Dodaj zapamiętane pytania' }).click()

  await expect(page).toHaveURL(/\/pytania-z-egzaminu\?egzamin=written/)
  await page
    .getByRole('textbox', { name: 'Treść pytania' })
    .fill('Jaka jest minimalna szerokość użytkowa schodów w budynku mieszkalnym?')
  await page.getByRole('radio', { name: 'Pamiętam sens' }).click()
  await page.getByRole('button', { name: 'Wyślij pytania' }).click()
  await expect(toastsOn(page).getByText('Dziękujemy za przesłanie pytań.')).toBeVisible()

  await expect(page).toHaveURL(/\/profil\/zgloszenia/)
  const recalledSet = reports.getByRole('listitem').filter({ hasText: 'Pytania z egzaminu' })
  await expect(recalledSet).toContainText('Egzamin pisemny')
  await expect(recalledSet).toContainText('Sesja Nadzwyczajna')
})

test('a dismissed survey prompt stays closed on every visit, the session tile keeps the link and the survey resumes where the learner left it', async ({
  onboarded: { page },
}) => {
  await page.goto('/start')
  const prompt = page.getByRole('dialog', { name: 'Jak poszedł Ci egzamin pisemny?' })
  await prompt.getByRole('button', { name: 'Nie teraz' }).click()
  await expect(prompt).toBeHidden()

  await page.reload()
  await expect(page.getByRole('link', { name: 'Cel dzienny', exact: true })).toBeVisible()
  const surveyLink = page.getByRole('link', { name: /Egzamin pisemny za Tobą - wypełnij ankietę/ })
  await expect(surveyLink).toBeVisible()
  await expect(prompt).toBeHidden()

  await surveyLink.click()
  await page.getByRole('radio', { name: 'Zdany', exact: true }).click()
  await page.getByRole('button', { name: 'Dalej' }).click()
  await expect(page.getByRole('heading', { name: 'Jak trudny był egzamin?' })).toBeVisible()

  await page.goto('/ankieta-po-egzaminie')
  await expect(page.getByRole('heading', { name: 'Jak trudny był egzamin?' })).toBeVisible()
  await page.getByRole('button', { name: 'Poprzedni krok' }).click()
  await expect(page.getByRole('radio', { name: 'Zdany', exact: true })).toBeChecked()
})
