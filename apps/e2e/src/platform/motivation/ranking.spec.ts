import { expect } from '@playwright/test'
import { test } from '~e2e/fixtures/platform/test'

const buildingLaw = 'Ustawa z dnia 7 lipca 1994 r. — Prawo budowlane'

test('XP earned while studying places the learner in the ranking with a link to their profile', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny')
  await page.getByRole('link', { name: new RegExp(buildingLaw) }).click()
  await page.getByRole('link', { name: 'Zacznij naukę' }).click()
  await page.getByRole('button', { name: 'Zacznij sesję' }).click()
  await page
    .getByRole('radiogroup', { name: 'Wybierz odpowiedź' })
    .getByRole('radio')
    .first()
    .click()
  await page.getByRole('button', { name: 'Sprawdź' }).click()
  await expect(page.getByRole('main').getByRole('status')).toContainText(/\+\d+ cegieł/)

  await page.getByRole('link', { name: 'Ranking' }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: 'Ranking' })).toBeVisible()

  const periods = page.getByRole('navigation', { name: 'Okres rankingu' })
  await expect(periods.getByRole('link', { name: 'Moja sesja' })).toHaveAttribute(
    'aria-current',
    'true',
  )

  const ownRow = page.getByRole('listitem').filter({ hasText: '(Ty)' })
  const summary = page.getByRole('region', { name: 'Twój wynik' })
  await expect(ownRow).toBeVisible()
  await expect(summary).toContainText(/Twoje miejsce: \d+\./)

  await periods.getByRole('link', { name: 'Ten tydzień' }).click()
  await expect(page).toHaveURL(/okres=tydzien/)
  await expect(ownRow).toBeVisible()

  await periods.getByRole('link', { name: 'Poprzedni miesiąc' }).click()
  await expect(page).toHaveURL(/okres=poprzedni-miesiac/)
  await expect(ownRow).toBeHidden()

  await periods.getByRole('link', { name: 'Ten miesiąc' }).click()
  await ownRow.getByRole('link').click()
  await expect(page).toHaveURL(/\/uzytkownik\//)

  await page.goBack()
  await summary.getByRole('link', { name: /Twoje miejsce/ }).click()
  await expect(page).toHaveURL(/\/profil\/odznaki/)
  const streakBadges = page.getByRole('region', { name: 'Seria dni nauki' })
  await expect(streakBadges.getByRole('listitem')).toHaveCount(6)
  await expect(streakBadges.getByText('Następny próg')).toHaveCount(0)
  await expect(streakBadges.getByText('Do zdobycia')).toHaveCount(0)

  const firstStreak = streakBadges.getByRole('button', { name: /Seria 7 dni nauki.*50 cegiełek/ })
  await firstStreak.click()
  const badgeDetails = page.getByRole('dialog', { name: 'Seria 7 dni nauki' })
  await expect(badgeDetails).toContainText('Zalicz 7 dni w jednej serii.')
  await expect(badgeDetails).toContainText('+50 cegiełek')
  await page.keyboard.press('Escape')
  await expect(badgeDetails).toBeHidden()
  await expect(firstStreak).toBeFocused()

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('link', { name: /Rywalizuj z innymi/ }).click()
  await expect(page).toHaveURL(/\/ranking/)
  // EXTERNAL: Playwright's fixed clock keeps performance.now() running across reloads while the animation timeline restarts, so a reload here would schedule motion's animations seconds ahead.
  await page.goBack()
  await firstStreak.click()
  await expect(badgeDetails).toHaveCSS('transform', 'none')
  await expect(badgeDetails).toHaveCSS('opacity', '1')
  await page.keyboard.press('Escape')
  await expect(badgeDetails).toBeHidden()
  await expect(firstStreak).toBeFocused()
})
