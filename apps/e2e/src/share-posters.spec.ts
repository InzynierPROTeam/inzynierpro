import { readFile } from 'node:fs/promises'

import { expect, type Page } from '@playwright/test'
import { test } from '~e2e/test/fixtures'

const withoutFileSharing = (page: Page) =>
  page.addInitScript(() => {
    Reflect.deleteProperty(Navigator.prototype, 'canShare')
    Reflect.deleteProperty(Navigator.prototype, 'share')
  })

const downloadPoster = async (page: Page) => {
  const download = page.waitForEvent('download')
  await page.getByRole('dialog').getByRole('button', { name: 'Pobierz' }).click()
  const file = await download
  const png = await readFile(await file.path())

  return {
    fileName: file.suggestedFilename(),
    signature: png.subarray(1, 4).toString('ascii'),
    width: png.readUInt32BE(16),
    height: png.readUInt32BE(20),
  }
}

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
  await page.getByRole('button', { name: 'Udostępnij', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Pokaż swoją serię' })
  await expect(dialog).toContainText('Dzisiaj zaczynam')

  expect(await downloadPoster(page)).toEqual({
    fileName: 'inzynierpro-streak.png',
    signature: 'PNG',
    width: 1080,
    height: 1350,
  })
})
