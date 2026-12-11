import { readFile } from 'node:fs/promises'

import type { Page } from '@playwright/test'

export const withoutFileSharing = (page: Page) =>
  page.addInitScript(() => {
    Reflect.deleteProperty(Navigator.prototype, 'canShare')
    Reflect.deleteProperty(Navigator.prototype, 'share')
  })

export const downloadPoster = async (page: Page) => {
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
