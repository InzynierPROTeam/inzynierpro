import { expect, type Page } from '@playwright/test'
import { SecureRandom } from 'effect/crypto'
import { adminUrl, platformUrl } from '~e2e/environment'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { test } from '~e2e/fixtures/admin/test'
import { onboardLearner, technicalConfiguration, useLearnerPage } from '~e2e/fixtures/platform/test'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { toastsOn } from '~e2e/support/live-regions'

const addPublishedSession = async (page: Page, name: string) => {
  await page.goto('/sesje-egzaminacyjne/dodaj')
  await page.getByRole('textbox', { name: 'Nazwa sesji' }).fill(name)
  await page.getByLabel('Egzamin pisemny', { exact: true }).fill('2030-05-24T10:00')
  await page.getByLabel('Planowany termin egzaminu ustnego').fill('2030-06-10T09:00')
  await page.getByLabel('Zamknięcie wyboru sesji').fill('2030-06-30T23:00')
  await page.getByRole('textbox', { name: 'Adres źródła' }).fill('https://example.org/terminarz')
  await page.getByRole('checkbox', { name: 'Widoczna dla uczących się' }).click()
  await page.getByRole('button', { name: 'Zapisz' }).click()
  await expect(toastsOn(page).getByText('Zapisano')).toBeVisible()
}

const chooseSession = async (page: Page, name: string) => {
  await page.goto('/twoja-sesja')

  const exams = page.getByRole('region', { name: 'Egzaminy w sesji', exact: true })

  await exams.getByRole('button', { name: 'Zmień datę egzaminu pisemnego' }).click()

  const dialog = page.getByRole('dialog', { name: 'Zmień datę egzaminu pisemnego' })

  await dialog.getByRole('combobox', { name: 'Nowa sesja egzaminacyjna' }).click()
  await page.getByRole('option', { name: `${name} · ~24 maja 2030`, exact: true }).click()
  await dialog.getByRole('button', { name: 'Zapisz termin' }).click()
  await expect(dialog).toBeHidden()
}

test('an editor confirms a written date and a learner with that goal is told about it', async ({
  visitor: editor,
  browser,
}) => {
  const name = `Sesja testowa ${SecureRandom.uuidV7Unsafe().slice(-12)}`
  const staff = await createStaffAccount('staff', 'chambers:manage')

  await shareSession(editor, staff.jar, adminUrl)
  await addPublishedSession(editor, name)

  const learnerContext = await browser.newContext({ baseURL: platformUrl })
  const learner = await learnerContext.newPage()

  await useLearnerPage(learner, async page => {
    await onboardLearner(page, technicalConfiguration)
    await chooseSession(page, name)

    await editor.goto('/sesje-egzaminacyjne')
    await editor.getByRole('link', { name, exact: true }).click()
    await editor.getByRole('checkbox', { name: 'Data egzaminu pisemnego potwierdzona' }).click()
    await editor.getByRole('button', { name: 'Zapisz' }).click()
    await expect(toastsOn(editor).getByText('Zapisano')).toBeVisible()

    await page.reload()
    await page.getByRole('button', { name: /^Powiadomienia, nieprzeczytane: [1-9]/ }).click()

    const notification = page
      .getByRole('list', { name: 'Lista powiadomień' })
      .getByRole('listitem')
      .filter({ hasText: name })

    await expect(notification).toContainText('Potwierdzona data egzaminu pisemnego')
    await notification.getByRole('button', { name: 'Zobacz terminy' }).click()

    const exams = page.getByRole('region', { name: 'Egzaminy w sesji', exact: true })

    await expect(exams.getByRole('heading', { name, exact: true })).toBeVisible()
    await expect(exams.getByText('24 maja 2030', { exact: true })).toBeVisible()
  })

  await learnerContext.close()
})
