import { QualificationPathsResponse } from '@inzpro/api-contracts/modules/preparation/responses'
import { expect, type Page } from '@playwright/test'
import { Schema } from 'effect'
import { apiUrl } from '~e2e/environment'
import { test } from '~e2e/test/fixtures'

const openStage = async (page: Page, name: RegExp) => {
  await page.getByRole('button', { name }).click()

  return page.getByRole('dialog').filter({ has: page.getByRole('heading', { name }) })
}

const piibAutumn2027Session = '90000000-0000-4000-8000-000000000003'

const changeTargetSession = async (page: Page, examSessionId: string) => {
  const paths = Schema.decodeUnknownSync(Schema.toCodecJson(QualificationPathsResponse))(
    await (await page.request.get(`${apiUrl}/api/v1/preparation/paths`)).json(),
  )

  const path = paths.data[0]!

  const response = await page.request.post(`${apiUrl}/api/v1/preparation/paths/${path.id}/goal`, {
    data: { examSessionId, oralExamDate: null, expectedVersion: path.goal.version },
  })

  expect(response.ok()).toBe(true)
}

test('a learner opens the guide from My chamber, chooses a chamber from the banner and sees its unconfirmed date', async ({
  onboarded: { page },
}) => {
  await page.goto('/moja-izba')
  await page.getByRole('link', { name: 'Otwórz przewodnik', exact: true }).click()

  await expect(
    page.getByRole('heading', { name: 'Twoja sesja egzaminacyjna', exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'Tu jesteś' })).toBeVisible()

  const applicationName = /^2\. Wniosek do okręgowej komisji kwalifikacyjnej/
  const application = await openStage(page, applicationName)

  await expect(application.getByText('Termin jeszcze nieznany')).toBeVisible()
  await page.keyboard.press('Escape')

  await expect(page.getByText('Wybierz izbę, aby zobaczyć lokalne terminy')).toBeVisible()
  await page.getByRole('button', { name: 'Wybierz izbę', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Wybierz izbę okręgową' })
  await dialog.getByRole('combobox', { name: 'Twoja izba okręgowa' }).click()
  await page
    .getByRole('option', { name: 'Lubelska Okręgowa Izba Inżynierów Budownictwa', exact: true })
    .click()
  await dialog.getByRole('button', { name: 'Zapisz izbę', exact: true }).click()

  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('Wybierz izbę, aby zobaczyć lokalne terminy')).toHaveCount(0)

  const updatedApplication = await openStage(page, applicationName)

  await expect(updatedApplication.getByText('~ 1 stycznia 2027 – 31 stycznia 2027')).toBeVisible()
  await expect(updatedApplication.getByText('niepotwierdzony', { exact: true })).toBeVisible()
  await expect(
    updatedApplication.getByRole('link', { name: 'Źródło', exact: true }),
  ).toHaveAttribute('href', 'https://lub.piib.org.pl/uprawnienia/sesja-egzaminacyjna/')
})

test('a learner sets their own oral exam date from the guide and sees it as their date', async ({
  onboarded: { page },
}) => {
  await page.goto('/twoja-sesja')

  const oralExam = await openStage(page, /^6\. Egzamin ustny/)

  await expect(oralExam.getByText('Termin jeszcze nieznany')).toBeVisible()
  await oralExam
    .getByRole('button', { name: 'Ustaw swój termin egzaminu ustnego', exact: true })
    .click()

  const dialog = page.getByRole('dialog', { name: 'Twój termin egzaminu ustnego' })
  await dialog.getByRole('button', { name: 'Dzień egzaminu ustnego', exact: true }).click()
  await page.getByRole('button', { name: /28 maja 2027/ }).click()
  await dialog.getByRole('button', { name: 'Zapisz termin', exact: true }).click()

  await expect(dialog).toHaveCount(0)
  await expect(oralExam.getByText('28 maja 2027', { exact: true })).toBeVisible()
  await expect(oralExam.getByText('Twój termin', { exact: true })).toBeVisible()
  await expect(
    oralExam.getByRole('button', { name: 'Zmień swój termin egzaminu ustnego', exact: true }),
  ).toBeVisible()
})

test('a learner ticks checklist items, changes the target session and finds only the session-independent tick carried over, with the old checklist in history', async ({
  onboarded: { page },
}) => {
  await page.goto('/twoja-sesja')
  await expect(page.getByRole('listitem').filter({ hasText: 'Tu jesteś' })).toBeVisible()
  await expect(page.getByText('0/7, następny krok:', { exact: true })).toBeVisible()

  const checklistTile = page.getByRole('button', { name: 'Twoja lista formalności', exact: true })

  await checklistTile.click()

  const checklist = page.getByRole('list', { name: 'Lista formalności', exact: true })

  const portalRegistration = checklist.getByRole('checkbox', {
    name: 'Zarejestruj się w Portalu PIIB',
    exact: true,
  })

  const examFee = checklist.getByRole('checkbox', { name: 'Wpłać opłatę za egzamin', exact: true })

  await portalRegistration.click()
  await expect(portalRegistration).toBeChecked()
  await examFee.click()
  await expect(examFee).toBeChecked()
  await expect(page.getByText('Zrobione: 2 z 7', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByText('2/7, następny krok:', { exact: true })).toBeVisible()

  await changeTargetSession(page, piibAutumn2027Session)
  await page.reload()
  await checklistTile.click()

  await expect(page.getByRole('heading', { name: 'Sesja Jesienna', exact: true })).toBeVisible()
  await expect(portalRegistration).toBeChecked()
  await expect(examFee).not.toBeChecked()
  await expect(page.getByText('Zrobione: 1 z 7', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Poprzednie listy', exact: true }).click()

  const previous = page
    .getByRole('dialog', { name: 'Poprzednie listy formalności' })
    .getByRole('region', { name: 'Sesja Wiosenna', exact: true })

  await expect(previous.getByText('Zrobione: 2 z 7', { exact: true })).toBeVisible()
})

test('the session page opened from Start shows the guide and the exam dates', async ({
  onboarded: { page },
}) => {
  await page.goto('/start')
  await page.getByRole('link', { name: 'Sesja Wiosenna', exact: true }).click()

  await expect(
    page.getByRole('heading', { name: 'Twoja sesja egzaminacyjna', exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('region', { name: 'Etapy i terminy', exact: true })).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Twoja lista formalności', exact: true }),
  ).toBeVisible()

  const exams = page.getByRole('region', { name: 'Egzaminy w sesji', exact: true })

  await expect(exams.getByRole('heading', { name: 'Sesja Wiosenna', exact: true })).toBeVisible()
  await expect(exams.getByRole('heading', { name: 'Egzamin pisemny', exact: true })).toBeVisible()
  await expect(exams.getByText('21 maja 2027', { exact: true })).toBeVisible()
})
