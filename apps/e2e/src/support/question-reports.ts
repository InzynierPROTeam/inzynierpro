import { expect, type Locator } from '@playwright/test'

export const reportUnclearQuestion = async (trigger: Locator) => {
  const page = trigger.page()

  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Zgłoś błąd w pytaniu' })
  await dialog.getByRole('radio', { name: 'Niejasna treść' }).click()
  await dialog.getByRole('button', { name: 'Wyślij zgłoszenie' }).click()
  await expect(dialog).toBeHidden()
}
