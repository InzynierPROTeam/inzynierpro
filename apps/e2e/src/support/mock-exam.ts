import type { Page } from '@playwright/test'

export const openQuestionMap = async (page: Page) => {
  await page.getByRole('button', { name: 'Mapa pytań' }).click()

  return page
    .getByRole('dialog', { name: 'Mapa pytań' })
    .getByRole('navigation', { name: 'Pytania egzaminu' })
}

export const chooseExamOption = async (page: Page, name: 'Zakończ egzamin' | 'Porzuć egzamin') => {
  await page.getByRole('button', { name: 'Opcje egzaminu' }).click()
  await page.getByRole('menuitem', { name }).click()
}

export const finishMockExam = async (page: Page) => {
  await chooseExamOption(page, 'Zakończ egzamin')
  await page
    .getByRole('dialog', { name: 'Zakończyć egzamin?' })
    .getByRole('button', { name: 'Zakończ i zobacz wynik' })
    .click()
}
