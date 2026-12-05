import { expect } from '@playwright/test'
import { test } from '~e2e/test/fixtures'

test('a learner reports questions from the exam from the profile and sees the set in My reports', async ({
  onboarded: { page },
}) => {
  await page.goto('/profil')
  await page.getByRole('link', { name: 'Zgłoś pytania z egzaminu' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Pytania z Twojego egzaminu' }),
  ).toBeVisible()

  const form = page.getByRole('main')
  await form.getByRole('radio', { name: 'Egzamin ustny' }).click()
  await form.getByRole('button', { name: 'Wyślij pytania' }).click()
  await expect(form.getByText('Wpisz treść zapamiętanego pytania.')).toBeVisible()

  await form
    .getByRole('textbox', { name: 'Treść pytania 1' })
    .fill('Omów obowiązki kierownika budowy przy przejmowaniu terenu budowy.')
  await form.getByRole('radio', { name: 'Pamiętam dosłownie' }).click()
  await form.getByRole('button', { name: 'Dodaj pytanie' }).click()
  await form
    .getByRole('textbox', { name: 'Treść pytania 2' })
    .fill('Kiedy wymagane jest pozwolenie na użytkowanie?')
  await form
    .getByRole('radiogroup', { name: 'Jak dobrze pamiętasz pytanie 2?' })
    .getByRole('radio', { name: 'Nie jestem pewien' })
    .click()
  await form
    .getByRole('textbox', { name: 'Uwaga do pytania 2 (opcjonalnie)' })
    .fill('Pytanie zadał przewodniczący komisji.')
  await form.getByRole('button', { name: 'Wyślij pytania' }).click()

  await expect(page.getByText('Dziękujemy za przesłanie pytań.')).toBeVisible()
  await expect(page).toHaveURL(/\/profil\/zgloszenia$/)

  const reports = page.getByRole('region', { name: 'Moje zgłoszenia' })
  const recalledSet = reports.getByRole('listitem').filter({ hasText: 'Pytania z egzaminu' })

  await expect(recalledSet).toContainText('Egzamin ustny')
  await expect(recalledSet).toContainText('Przyjęte')
  await expect(recalledSet).toContainText('Liczba pytań: 2')
  await expect(recalledSet).toContainText('Pytanie zadał przewodniczący komisji.')
})
