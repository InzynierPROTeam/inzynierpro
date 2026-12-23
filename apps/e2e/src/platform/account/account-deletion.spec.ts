import { expect } from '@playwright/test'
import { materialUpdateEmailDomain, test } from '~e2e/fixtures/platform/test'
import { toastsOn } from '~e2e/support/live-regions'
import { finishMockExam } from '~e2e/support/mock-exam'
import { downloadPoster, withoutFileSharing } from '~e2e/support/posters'

test.use({ emailDomain: materialUpdateEmailDomain })

test('a learner reviews a material update, shares a mock exam result and deletes the account', async ({
  onboarded: { page, account },
}) => {
  await withoutFileSharing(page)
  await page.goto('/start')

  const unreadBell = page.getByRole('button', { name: 'Powiadomienia, nieprzeczytane: 1' })

  await expect(async () => {
    await page.reload()
    await expect(unreadBell).toBeVisible({ timeout: 1_000 })
  }).toPass()

  await unreadBell.click()
  await page
    .getByRole('list', { name: 'Lista powiadomień' })
    .getByRole('listitem')
    .filter({ hasText: 'Aktualizacja materiału' })
    .getByRole('button', { name: 'Zobacz zmiany' })
    .click()
  await expect(page.getByRole('heading', { level: 1, name: 'Zmiany w materiale' })).toBeVisible()

  await page
    .getByRole('link', { name: /Zaktualizowane/ })
    .first()
    .click()
  await expect(page.getByText('Pytanie pisemne')).toBeVisible()
  await expect(page.getByRole('radiogroup', { name: 'Odpowiedzi' })).toBeVisible()

  await page.goto('/pisemny/egzamin/start')
  await page.getByRole('button', { name: 'Rozpocznij egzamin' }).click()
  await finishMockExam(page)
  await expect(page.getByRole('heading', { level: 1, name: 'Podsumowanie egzaminu' })).toBeVisible()
  await page.getByRole('button', { name: 'Udostępnij wynik' }).click()

  expect(await downloadPoster(page)).toMatchObject({
    fileName: 'inzynierpro-wynik-egzaminu.png',
    signature: 'PNG',
  })

  await page.goto('/profil')
  await page.getByRole('link', { name: 'Usuń konto' }).click()

  const deletion = page.getByRole('main')

  await expect(deletion.getByRole('heading', { level: 1, name: 'Usuń konto' })).toBeVisible()
  await expect(deletion).toContainText('notatki, ulubione pytania')
  await deletion.getByRole('button', { name: 'Usuń konto' }).click()

  await expect(toastsOn(page).getByText('Konto zostało usunięte.')).toBeVisible()
  await expect(page).toHaveURL(/\/$/)

  await page.goto('/logowanie')
  await page.getByRole('textbox', { name: 'Email' }).fill(account.email)
  await page.getByRole('button', { name: 'Kontynuuj z Emailem' }).click()

  await expect(page.getByText('To konto zostało usunięte.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Wprowadź kod' })).toBeHidden()
})
