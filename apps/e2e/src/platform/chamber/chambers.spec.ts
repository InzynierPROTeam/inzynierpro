import { expect } from '@playwright/test'
import { test } from '~e2e/fixtures/platform/test'

test('a learner chooses, changes and clears a district chamber and reads sourced contacts', async ({
  onboarded: { page },
}) => {
  await page.goto('/moja-izba')

  await expect(page.getByRole('heading', { name: 'Izba krajowa', level: 1 })).toBeVisible()
  const national = page.getByRole('region', { name: 'Izba krajowa', exact: true })
  const district = page.getByRole('region', { name: 'Izba okręgowa', exact: true })
  await expect(national.getByText('Polska Izba Inżynierów Budownictwa')).toBeVisible()
  await expect(national.getByText('Biuro PIIB')).toBeVisible()
  await expect(district.getByText('Nie wybrano izby okręgowej')).toBeVisible()

  await district.getByRole('button', { name: 'Wybierz izbę', exact: true }).click()
  const chooser = page.getByRole('dialog', { name: 'Wybierz izbę okręgową' })
  await chooser.getByRole('combobox', { name: 'Twoja izba okręgowa' }).click()
  await page
    .getByRole('option', { name: 'Dolnośląska Okręgowa Izba Inżynierów Budownictwa', exact: true })
    .click()
  await chooser.getByRole('button', { name: 'Zapisz izbę', exact: true }).click()
  await expect(chooser).toBeHidden()

  await expect(district.getByText('Dolnośląska Okręgowa Izba Inżynierów Budownictwa')).toBeVisible()
  await expect(district.getByRole('link', { name: /\+48 71 337 62 30/ })).toHaveAttribute(
    'href',
    'tel:+48713376230',
  )
  await expect(district.getByRole('link', { name: /dos@dos\.piib\.org\.pl/ })).toHaveAttribute(
    'href',
    'mailto:dos@dos.piib.org.pl',
  )
  await expect(
    district.getByRole('link', { name: /ul\. Odrzańska 22, 50-114 Wrocław/ }),
  ).toHaveAttribute('href', /https:\/\/www.google.com\/maps\/search/)
  await expect(district.getByText(/Sprawdzono .+ na podstawie:/)).toBeVisible()
  await expect(district.getByRole('link', { name: 'źródło', exact: true })).toHaveAttribute(
    'href',
    'https://www.dos.piib.org.pl/kontakt',
  )
  await page.reload()
  await expect(district.getByText('Biuro DOIIB')).toBeVisible()

  await district.getByRole('button', { name: 'Zmień izbę', exact: true }).click()
  await expect(chooser.getByRole('button', { name: 'Zapisz izbę', exact: true })).toBeDisabled()
  await chooser.getByRole('combobox', { name: 'Twoja izba okręgowa' }).click()
  await page
    .getByRole('option', {
      name: 'Kujawsko-Pomorska Okręgowa Izba Inżynierów Budownictwa',
      exact: true,
    })
    .click()
  await chooser.getByRole('button', { name: 'Zapisz izbę', exact: true }).click()
  await expect(district.getByText('Nie mamy jeszcze danych kontaktowych tej izby.')).toBeVisible()

  await district.getByRole('button', { name: 'Zmień izbę', exact: true }).click()
  await chooser.getByRole('combobox', { name: 'Twoja izba okręgowa' }).click()
  await page.getByRole('option', { name: 'Nie wybrano izby', exact: true }).click()
  await chooser.getByRole('button', { name: 'Zapisz izbę', exact: true }).click()
  await expect(district.getByText('Nie wybrano izby okręgowej')).toBeVisible()
  await expect(national.getByText('Biuro PIIB')).toBeVisible()
})
