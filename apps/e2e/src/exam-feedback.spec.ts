import { expect } from '@playwright/test'
import { smallPathConfiguration, test } from '~e2e/test/fixtures'
import { reportUnclearQuestion } from '~e2e/test/question-reports'

const buildingLaw = 'Ustawa z dnia 7 lipca 1994 r. — Prawo budowlane'

const recentExamSession = '90000000-0000-4000-8000-000000000017'

test.use({
  pathConfiguration: { ...smallPathConfiguration, examSessionId: recentExamSession },
  accessScope: 'written',
})

test('after the written exam a learner reports an error, fills part of the survey and sends recalled questions from its last step', async ({
  onboarded: { page },
}) => {
  await page.goto('/nauka')
  await page.getByRole('link', { name: new RegExp(buildingLaw) }).click()
  await page.getByRole('button', { name: 'Zacznij naukę' }).click()
  await page.getByRole('button', { name: 'Zacznij sesję' }).click()
  await page
    .getByRole('radiogroup', { name: 'Wybierz odpowiedź' })
    .getByRole('radio')
    .first()
    .click()
  await page.getByRole('button', { name: 'Sprawdź' }).click()
  await reportUnclearQuestion(page.getByRole('button', { name: 'Zgłoś błąd' }))

  await page.goto('/profil/zgloszenia')
  const reports = page.getByRole('region', { name: 'Moje zgłoszenia' })
  await expect(reports.getByRole('listitem').filter({ hasText: 'Niejasna treść' })).toBeVisible()

  await page.goto('/start')
  const prompt = page.getByRole('dialog', { name: 'Jak poszedł Ci egzamin pisemny?' })
  await prompt.getByRole('button', { name: 'Wypełnij ankietę' }).click()
  await expect(page).toHaveURL(/\/ankieta-po-egzaminie/)

  const difficulty = page
    .getByRole('radiogroup', { name: 'Jak trudny był egzamin?' })
    .getByRole('radio', { name: '4', exact: true })

  await page.getByRole('radio', { name: 'Jeszcze nie wiem' }).click()
  await page.getByRole('button', { name: 'Dalej' }).click()
  await difficulty.click()
  await page.getByRole('button', { name: 'Dalej' }).click()
  await expect(page.getByText('Krok 3 z 4')).toBeVisible()

  await page.goto('/start')
  await expect(prompt).toBeHidden()
  await page.getByRole('link', { name: /Egzamin pisemny za Tobą — wróć do ankiety/ }).click()
  await expect(page.getByRole('radio', { name: 'Jeszcze nie wiem' })).toBeChecked()
  await page.getByRole('button', { name: 'Dalej' }).click()
  await expect(difficulty).toBeChecked()

  await page.getByRole('button', { name: 'Dalej' }).click()
  await page.getByRole('button', { name: 'Dalej' }).click()
  await page.getByRole('button', { name: 'Zakończ' }).click()
  await expect(page.getByText('Dziękujemy za odpowiedzi!')).toBeVisible()
  await page.getByRole('button', { name: 'Dodaj zapamiętane pytania' }).click()

  const recalled = page.getByRole('dialog', { name: 'Pytania z Twojego egzaminu' })
  await expect(recalled.getByRole('radio', { name: 'Egzamin pisemny' })).toBeChecked()
  await recalled
    .getByRole('textbox', { name: 'Treść pytania 1' })
    .fill('Jaka jest minimalna szerokość użytkowa schodów w budynku mieszkalnym?')
  await recalled.getByRole('radio', { name: 'Pamiętam sens' }).click()
  await recalled.getByRole('button', { name: 'Wyślij pytania' }).click()
  await expect(page.getByText('Dziękujemy za przesłanie pytań.')).toBeVisible()
  await expect(recalled).toBeHidden()

  await page.goto('/profil/zgloszenia')
  const recalledSet = reports.getByRole('listitem').filter({ hasText: 'Pytania z egzaminu' })
  await expect(recalledSet).toContainText('Egzamin pisemny')
  await expect(recalledSet).toContainText('Sesja Nadzwyczajna')
})

test('a dismissed survey prompt stays closed, the session tile keeps the link and the survey stays open from the profile', async ({
  onboarded: { page },
}) => {
  await page.goto('/start')
  const prompt = page.getByRole('dialog', { name: 'Jak poszedł Ci egzamin pisemny?' })
  await prompt.getByRole('button', { name: 'Nie teraz' }).click()
  await expect(prompt).toBeHidden()

  await page.reload()
  await expect(page.getByRole('link', { name: 'Cel dzienny', exact: true })).toBeVisible()
  await expect(
    page.getByRole('link', { name: /Egzamin pisemny za Tobą — wypełnij ankietę/ }),
  ).toBeVisible()
  await expect(prompt).toBeHidden()

  await page.goto('/profil')
  await page.getByRole('link', { name: 'Ankieta po egzaminie' }).click()
  await page.getByRole('radio', { name: 'Zdany', exact: true }).click()
  await page.getByRole('button', { name: 'Dalej' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Wstecz' }).click()
  await expect(page.getByRole('radio', { name: 'Zdany', exact: true })).toBeChecked()
})
