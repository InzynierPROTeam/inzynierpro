import { type Browser, expect, type Page } from '@playwright/test'
import { adminUrl, platformUrl } from '~e2e/environment'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { test } from '~e2e/fixtures/admin/test'
import { onboardLearner, technicalConfiguration, useLearnerPage } from '~e2e/fixtures/platform/test'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { standardsSyllabusPdf } from '~e2e/support/syllabus-pdf'

const sessionWithoutList = '90000000-0000-7000-8000-000000000005'

const seriesName = 'Wykaz norm PIIB (test)'

const createSeriesOnce = async (page: Page) => {
  await page.goto('/wykazy/dodaj-serie')
  await page.getByRole('combobox', { name: 'Izba' }).click()
  await page.getByRole('option', { name: 'PIIB' }).click()
  await page.getByRole('combobox', { name: 'Rodzaj wykazu' }).click()
  await page.getByRole('option', { name: 'Normy' }).click()
  await page.getByRole('textbox', { name: 'Nazwa serii' }).fill(seriesName)
  await page.getByRole('button', { name: 'Zapisz' }).click()
  await expect(
    page.getByText('Zapisano.').or(page.getByText('Ta izba ma już serię tego rodzaju.')),
  ).toBeVisible()
}

const sourcesOfLearner = async (
  browser: Browser,
  examSessionId: string,
  verify: (page: Page) => Promise<void>,
) => {
  const context = await browser.newContext({ baseURL: platformUrl })

  await useLearnerPage(await context.newPage(), async page => {
    await onboardLearner(page, { ...technicalConfiguration, examSessionId })
    await page.goto(`${platformUrl}/zrodla`)
    await expect(page.getByRole('link', { name: /Prawo budowlane/ })).toBeVisible()
    await verify(page)
  })

  await context.close()
}

test('a confirmed syllabus edition reaches the learners of its session only', async ({
  visitor: page,
  browser,
}) => {
  const catalogueNumber = 10_000 + Math.floor(Math.random() * 80_000)
  const designation = `PN-B-${catalogueNumber}:2027`
  const title = `Konstrukcje drewniane ${catalogueNumber}`
  const flaggedTitle = `Konstrukcje murowe ${catalogueNumber}`
  const number = `${catalogueNumber}/2027`

  const staff = await createStaffAccount('staff', 'sources:manage', 'work_items:handle')
  await shareSession(page, staff.jar, adminUrl)
  await createSeriesOnce(page)

  await page.goto('/wykazy/dodaj')
  await page.getByRole('combobox', { name: 'Seria' }).click()
  await page.getByRole('option', { name: /Wykaz norm PIIB/ }).click()
  await page.getByRole('textbox', { name: 'Numer wydania' }).fill(number)
  await page.getByLabel('Data publikacji').fill('2027-06-01')
  await page.getByLabel('Stan prawny na dzień').fill('2027-01-01')
  await page.getByRole('checkbox', { name: /Sesja Wiosenna.*2028/ }).click()
  await page.getByLabel('Plik PDF').setInputFiles({
    name: 'wykaz.pdf',
    mimeType: 'application/pdf',
    buffer: await standardsSyllabusPdf([
      { number: catalogueNumber, title, designation, appliesToStructuralConstruction: true },
      {
        number: catalogueNumber + 1,
        title: flaggedTitle,
        designation: `PN-B-${catalogueNumber + 1}:2027`,
        appliesToStructuralConstruction: false,
      },
    ]),
  })
  await expect(page.getByText('Liczba stron: 1')).toBeVisible()
  await page.getByRole('button', { name: 'Zapisz' }).click()
  await expect(page.getByRole('heading', { level: 1, name: new RegExp(number) })).toBeVisible()

  await page.getByRole('button', { name: 'Odczytaj z PDF' }).click()
  const flagged = page.getByRole('group').filter({ hasText: flaggedTitle }).first()
  await expect(flagged.getByText('Do sprawdzenia')).toBeVisible()
  await flagged.getByRole('button', { name: new RegExp(flaggedTitle) }).click()
  const specialization = flagged.getByRole('treeitem', { name: 'Konstrukcyjno-budowlana' })
  await specialization.getByText('Konstrukcyjno-budowlana', { exact: true }).click()
  const kind = specialization.getByRole('treeitem', { name: 'Kierowania robotami' })
  await kind.getByText('Kierowania robotami', { exact: true }).click()
  await kind.getByRole('treeitem', { name: 'Bez ograniczeń' }).click()
  await flagged.getByRole('checkbox', { name: 'Sprawdziłem tę pozycję' }).click()
  await page.getByRole('button', { name: 'Zapisz interpretację' }).click()
  await expect(page.getByText('Interpretacja w wersji 1')).toBeVisible()

  await page.goto('/zgloszenia')
  await page
    .getByRole('link', { name: /Przegląd wykazu/ })
    .first()
    .click()
  await expect(page.getByText(new RegExp(number))).toBeVisible()
  await page.getByRole('button', { name: 'Potwierdź wykaz' }).click()
  await expect(page.getByText(/· Potwierdzono /)).toBeVisible()

  await sourcesOfLearner(browser, technicalConfiguration.examSessionId, async learner => {
    await expect(learner.getByRole('link', { name: new RegExp(title) })).toHaveCount(0)
  })
  await sourcesOfLearner(browser, sessionWithoutList, async learner => {
    await expect(learner.getByRole('link', { name: new RegExp(title) })).toBeVisible()
    await expect(learner.getByRole('link', { name: new RegExp(flaggedTitle) })).toBeVisible()
  })
})
