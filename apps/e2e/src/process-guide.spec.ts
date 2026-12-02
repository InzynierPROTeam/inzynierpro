import { expect } from '@playwright/test'
import { test } from '~e2e/test/fixtures'

test('a learner opens the guide from My chamber, chooses a chamber from the banner and sees its unconfirmed date', async ({
  onboarded: { page },
}) => {
  await page.goto('/moja-izba')
  await page.getByRole('link', { name: 'Etapy i terminy uzyskania uprawnień', exact: true }).click()

  await expect(
    page.getByRole('heading', { name: 'Przewodnik po uprawnieniach', exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('listitem', { name: 'Jesteś tutaj', exact: true })).toBeVisible()

  const application = page.getByRole('listitem').filter({
    has: page.getByRole('heading', { name: '2. Wniosek do okręgowej komisji kwalifikacyjnej' }),
  })

  await expect(application.getByText('Termin jeszcze nieznany')).toBeVisible()

  await expect(page.getByText('Wybierz izbę, aby zobaczyć lokalne terminy')).toBeVisible()
  await page.getByRole('button', { name: 'Wybierz izbę', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Wybierz izbę okręgową' })
  await dialog.getByRole('combobox', { name: 'Twoja izba okręgowa' }).click()
  await page
    .getByRole('option', { name: 'Lubelska Okręgowa Izba Inżynierów Budownictwa', exact: true })
    .click()
  await dialog.getByRole('button', { name: 'Zapisz izbę', exact: true }).click()

  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('Wybierz izbę, aby zobaczyć lokalne terminy')).toHaveCount(0)
  await expect(application.getByText('~ 1 stycznia 2027 – 31 stycznia 2027')).toBeVisible()
  await expect(application.getByText('niepotwierdzony', { exact: true })).toBeVisible()
  await expect(application.getByRole('link', { name: 'Źródło', exact: true })).toHaveAttribute(
    'href',
    'https://lub.piib.org.pl/uprawnienia/sesja-egzaminacyjna/',
  )
})
