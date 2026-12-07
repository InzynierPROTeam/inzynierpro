import { expect } from '@playwright/test'
import { test } from '~e2e/test/fixtures'
import { downloadPoster, withoutFileSharing } from '~e2e/test/posters'

test('a learner downloads the result poster of a finished mock exam', async ({
  onboarded: { page },
}) => {
  await withoutFileSharing(page)
  await page.goto('/egzamin-probny/start')
  await page.getByRole('button', { name: 'Rozpocznij egzamin' }).click()
  await page.getByRole('button', { name: 'Zakończ egzamin' }).click()
  await page.getByRole('button', { name: 'Zakończ i zobacz wynik' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Podsumowanie egzaminu' })).toBeVisible()

  await page.getByRole('button', { name: 'Udostępnij wynik' }).click()
  const dialog = page.getByRole('dialog', { name: 'Pokaż wynik' })
  await expect(dialog).toContainText('Wynik: Negatywny')
  await expect(dialog).toContainText('0/10 poprawnych odpowiedzi')
  await expect(dialog).toContainText('www.inzynier.pro')

  expect(await downloadPoster(page)).toEqual({
    fileName: 'inzynierpro-wynik-egzaminu.png',
    signature: 'PNG',
    width: 1080,
    height: 1350,
  })
})

test('a learner downloads the streak poster from the streak in the app shell', async ({
  onboarded: { page },
}) => {
  await withoutFileSharing(page)
  await page.goto('/start')
  await page.getByRole('button', { name: /^Seria dni nauki/ }).click()
  await page
    .getByRole('dialog', { name: 'Seria dni nauki' })
    .getByRole('button', { name: 'Udostępnij', exact: true })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Pokaż swoją serię' })
  await expect(dialog).toContainText('Dzisiaj zaczynam')

  expect(await downloadPoster(page)).toEqual({
    fileName: 'inzynierpro-streak.png',
    signature: 'PNG',
    width: 1080,
    height: 1350,
  })
})
