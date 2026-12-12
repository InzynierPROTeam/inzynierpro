import { expect, type Page } from '@playwright/test'
import { test } from '~e2e/fixtures/platform/test'
import { alertsOn } from '~e2e/support/live-regions'
import { checkWrittenAnswer } from '~e2e/support/written-answers'

const buildingLaw = 'Ustawa z dnia 7 lipca 1994 r. — Prawo budowlane'

test('the written categories show the path documents and their progress', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny')

  const categories = page.getByRole('main').getByRole('list')
  await expect(categories.getByRole('link')).toHaveCount(2)
  await expect(categories.getByRole('link', { name: new RegExp(buildingLaw) })).toContainText(
    'Ukończone: 0 / 8 pytań',
  )
})

test('a category leads to the details of a study session for it', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny')
  await page.getByRole('link', { name: new RegExp(buildingLaw) }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'PB', exact: true })).toBeVisible()
  await expect(page.getByText(buildingLaw)).toBeVisible()
  await page.getByRole('link', { name: 'Zacznij naukę' }).click()

  await expect(page).toHaveURL(/\/pisemny\/start/)
  await expect(page.getByRole('heading', { name: 'Zacznij sesję nauki' })).toBeVisible()
  await expect(page.getByRole('definition').filter({ hasText: buildingLaw })).toBeVisible()
})

test('the start page leads to the next written study session', async ({ onboarded: { page } }) => {
  await page.goto('/start')
  await page
    .getByRole('region', { name: 'Nauka do egzaminu pisemnego' })
    .getByRole('link', { name: 'Zacznij naukę' })
    .click()

  await expect(page).toHaveURL(/\/pisemny\/start/)
  await expect(page.getByRole('heading', { name: 'Zacznij sesję nauki' })).toBeVisible()
})

test('the start page leads to oral study', async ({ onboarded: { page } }) => {
  await page.goto('/start')
  await page
    .getByRole('region', { name: 'Nauka do egzaminu ustnego' })
    .getByRole('link', { name: 'Zacznij naukę' })
    .click()

  await expect(page).toHaveURL(/\/ustny\/start$/)
  await expect(page.getByRole('heading', { name: 'Zacznij sesję nauki ustnej' })).toBeVisible()
})

test('a started session keeps its question and answer order and every entry point resumes it', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny')
  await page.getByRole('link', { name: new RegExp(buildingLaw) }).click()
  const categoryUrl = page.url()
  const categoryId = new URL(categoryUrl).pathname.split('/').at(-1)

  await page.getByRole('link', { name: 'Zacznij naukę' }).click()
  await page.getByRole('button', { name: 'Zacznij sesję' }).click()

  await expect(page).toHaveURL(/\/pisemny\/sesja\/[^/]+\/1\/?$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 8' })).toBeVisible()

  const answers = page.getByRole('radiogroup', { name: 'Wybierz odpowiedź' }).getByRole('radio')
  await expect(answers).toHaveCount(3)

  await page.getByRole('button', { name: 'Sprawdź' }).click()
  await expect(alertsOn(page)).toHaveText('Wybierz odpowiedź.')

  await answers.first().click()
  await expect(answers.first()).toBeChecked()
  await expect(alertsOn(page)).toBeHidden()

  const order = await answers.allTextContents()
  const sessionUrl = page.url()

  await page.reload()

  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 8' })).toBeVisible()
  await expect(answers).toHaveText(order)
  await expect(answers.first()).not.toBeChecked()

  await page.getByRole('link', { name: 'Kategoria' }).click()
  await expect(page).toHaveURL(categoryUrl)

  await page.getByRole('link', { name: 'Kontynuuj' }).click()
  await expect(page).toHaveURL(sessionUrl)
  await expect(answers).toHaveText(order)

  await page.goBack()
  await expect(page).toHaveURL(categoryUrl)

  await page.goto(`/pisemny/start?akt-prawny=${categoryId}`)
  await expect(page.getByRole('heading', { name: 'Masz trwającą sesję' })).toBeVisible()
  await page.getByRole('link', { name: 'Przejdź do sesji' }).click()
  await expect(page).toHaveURL(sessionUrl)

  await page.goto('/start')
  await page
    .getByRole('region', { name: 'Nauka do egzaminu pisemnego' })
    .getByRole('link', { name: 'Kontynuuj' })
    .click()
  await expect(page).toHaveURL(sessionUrl)
})

const startBuildingLawSession = async (page: Page) => {
  await page.goto('/pisemny')
  await page.getByRole('link', { name: new RegExp(buildingLaw) }).click()
  await page.getByRole('link', { name: 'Zacznij naukę' }).click()
  await page.getByRole('button', { name: 'Zacznij sesję' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 8' })).toBeVisible()

  return page.getByRole('radiogroup', { name: 'Wybierz odpowiedź' }).getByRole('radio')
}

const readHint = async (page: Page) => {
  await page.getByRole('button', { name: 'Podpowiedź' }).click()
  const dialog = page.getByRole('dialog', { name: 'Podpowiedź' })
  await expect(dialog).toBeVisible()
  const hint = (await dialog.getByRole('paragraph').first().textContent()) ?? ''
  await dialog.getByRole('button', { name: 'Zamknij' }).first().click()
  await expect(dialog).toBeHidden()

  return hint
}

test('checking an answer locks it and shows its result and explanation, also after reload', async ({
  onboarded: { page },
}) => {
  const answers = await startBuildingLawSession(page)

  await answers.nth(1).click()
  await checkWrittenAnswer(page)

  await expect(answers.nth(1)).toHaveAttribute('data-tone', /^(correct|incorrect)$/)
  await expect(answers.and(page.locator('[data-tone="correct"]'))).toHaveCount(1)
  const tone = await answers.nth(1).getAttribute('data-tone')
  await expect(answers.nth(1)).toBeChecked()
  await expect(answers.nth(1)).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Sprawdź' })).toBeHidden()

  const hint = await readHint(page)
  await expect(page.getByRole('main').getByText(hint, { exact: true })).toBeVisible()

  await page.reload()

  await expect(answers.nth(1)).toHaveAttribute('data-tone', tone ?? '')
  await expect(answers.nth(1)).toBeChecked()
  await expect(page.getByRole('main').getByText(hint, { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Następne pytanie' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 2 z 8' })).toBeVisible()
  await expect(answers.first()).not.toBeChecked()
  await expect(page.getByRole('button', { name: 'Sprawdź' })).toBeVisible()
})

test('the hint can be read before answering and the explanation is shown only after', async ({
  onboarded: { page },
}) => {
  const answers = await startBuildingLawSession(page)

  const hint = await readHint(page)
  await expect(page.getByRole('main').getByText(hint, { exact: true })).toBeHidden()

  await answers.first().click()
  await page.getByRole('button', { name: 'Sprawdź' }).click()

  await expect(answers.first()).toBeDisabled()
  await expect(page.getByRole('main').getByText(hint, { exact: true })).toBeVisible()
})
