import { QualificationPathsResponse } from '@inzpro/api-contracts/modules/preparation/responses'
import { expect, type Page } from '@playwright/test'
import { Schema } from 'effect'
import { apiUrl } from '~e2e/environment'
import { test } from '~e2e/test/fixtures'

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
  await page.getByRole('button', { name: 'Otwórz przewodnik', exact: true }).click()

  await expect(
    page.getByRole('heading', { name: 'Przewodnik po uprawnieniach', exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('listitem', { name: 'Jesteś tutaj', exact: true })).toBeVisible()

  const application = page.getByRole('listitem').filter({
    has: page.getByRole('heading', { name: '2. Wniosek do okręgowej komisji kwalifikacyjnej' }),
  })

  await expect(application.getByText('Termin jeszcze nieznany')).toBeVisible()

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
  await expect(application.getByText('~ 1 stycznia 2027 – 31 stycznia 2027')).toBeVisible()
  await expect(application.getByText('niepotwierdzony', { exact: true })).toBeVisible()
  await expect(application.getByRole('link', { name: 'Źródło', exact: true })).toHaveAttribute(
    'href',
    'https://lub.piib.org.pl/uprawnienia/sesja-egzaminacyjna/',
  )
})

test('a learner sets their own oral exam date from the guide and sees it as their date', async ({
  onboarded: { page },
}) => {
  await page.goto('/przewodnik')

  const oralExam = page.getByRole('listitem').filter({
    has: page.getByRole('heading', { name: '6. Egzamin ustny' }),
  })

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
  await page.goto('/przewodnik')
  await expect(page.getByRole('listitem', { name: 'Jesteś tutaj', exact: true })).toBeVisible()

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

  await changeTargetSession(page, piibAutumn2027Session)
  await page.reload()

  await expect(page.getByText(/^Sesja Jesienna, egzamin pisemny/)).toBeVisible()
  await expect(portalRegistration).toBeChecked()
  await expect(examFee).not.toBeChecked()
  await expect(page.getByText('Zrobione: 1 z 7', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Poprzednie listy', exact: true }).click()

  const previous = page
    .getByRole('dialog', { name: 'Poprzednie listy formalności' })
    .getByRole('region', { name: 'Sesja Wiosenna', exact: true })

  await expect(previous.getByText('Zrobione: 2 z 7', { exact: true })).toBeVisible()
})

test('the session page opened from Start shows the exam dates and the next guide stage and leads to the guide', async ({
  onboarded: { page },
}) => {
  await page.goto('/start')
  await page.getByRole('link', { name: 'Sesja Wiosenna', exact: true }).click()

  await expect(page.getByRole('heading', { name: 'Sesja Wiosenna', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Egzamin pisemny', exact: true })).toBeVisible()
  await expect(page.getByText('21 maja 2027', { exact: true })).toBeVisible()

  const guide = page.getByRole('region', { name: 'Przewodnik i checklista', exact: true })

  await expect(guide.getByText('Następny krok: 5. Egzamin pisemny', { exact: true })).toBeVisible()

  await guide.getByRole('button', { name: 'Otwórz przewodnik', exact: true }).click()

  await expect(
    page.getByRole('heading', { name: 'Przewodnik po uprawnieniach', exact: true }),
  ).toBeVisible()
})
