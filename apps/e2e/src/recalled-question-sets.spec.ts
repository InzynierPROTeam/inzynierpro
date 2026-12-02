import { expect } from '@playwright/test'
import { test } from '~e2e/test/fixtures'

test('a learner reports questions from the exam in the profile and sees the set in My reports', async ({
  onboarded: { page },
}) => {
  await page.goto('/profil')
  await page.getByRole('button', { name: 'Zgłoś pytania z egzaminu' }).click()

  const dialog = page.getByRole('dialog', { name: 'Pytania z Twojego egzaminu' })
  await dialog.getByRole('radio', { name: 'Egzamin ustny' }).click()
  await dialog.getByRole('button', { name: 'Wyślij pytania' }).click()
  await expect(dialog.getByText('Wpisz treść zapamiętanego pytania.')).toBeVisible()

  await dialog
    .getByRole('textbox', { name: 'Treść pytania 1' })
    .fill('Omów obowiązki kierownika budowy przy przejmowaniu terenu budowy.')
  await dialog.getByRole('radio', { name: 'Pamiętam dosłownie' }).click()
  await dialog.getByRole('button', { name: 'Dodaj pytanie' }).click()
  await dialog
    .getByRole('textbox', { name: 'Treść pytania 2' })
    .fill('Kiedy wymagane jest pozwolenie na użytkowanie?')
  await dialog
    .getByRole('radiogroup', { name: 'Jak dobrze pamiętasz pytanie 2?' })
    .getByRole('radio', { name: 'Nie jestem pewien' })
    .click()
  await dialog
    .getByRole('textbox', { name: 'Uwaga do pytania 2 (opcjonalnie)' })
    .fill('Pytanie zadał przewodniczący komisji.')
  await dialog.getByRole('button', { name: 'Wyślij pytania' }).click()

  await expect(page.getByText('Dziękujemy za przesłanie pytań.')).toBeVisible()
  await expect(dialog).toBeHidden()

  const reports = page.getByRole('region', { name: 'Moje zgłoszenia' })
  const recalledSet = reports.getByRole('listitem').filter({ hasText: 'Pytania z egzaminu' })

  await expect(recalledSet).toContainText('Egzamin ustny')
  await expect(recalledSet).toContainText('Przyjęte')
  await expect(recalledSet).toContainText('Liczba pytań: 2')
  await expect(recalledSet).toContainText('Pytanie zadał przewodniczący komisji.')
})
