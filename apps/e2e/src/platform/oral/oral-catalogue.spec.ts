import { expect } from '@playwright/test'
import { smallPathConfiguration, technicalConfiguration, test } from '~e2e/fixtures/platform/test'

test.describe('a path with seeded oral material', () => {
  test.use({ pathConfiguration: smallPathConfiguration })

  test('lists its oral categories with question counts and progress', async ({
    onboarded: { page },
  }) => {
    await page.goto('/ustny')

    const categories = [
      'Proces inwestycyjny i pozwolenie na budowę',
      'Uczestnicy procesu budowlanego',
      'Warunki techniczne w projektowaniu',
    ]

    await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText([
      'Kontynuuj naukę',
      'Powtórka',
      'Ulubione pytania',
      'Notatki',
      'Kategorie',
      ...categories,
    ])
    await expect(page.getByText('Ukończone: 0 / 4 pytań')).toHaveCount(categories.length)

    for (const category of categories) {
      await expect(
        page.getByRole('progressbar', { name: `Postęp nauki: ${category}` }),
      ).toBeVisible()
    }
  })
})

test.describe('a path without oral material', () => {
  test.use({
    pathConfiguration: {
      ...technicalConfiguration,
      qualificationScopeId: '80000000-0000-4000-8000-000000000002',
    },
  })

  test('shows that none is available yet', async ({ onboarded: { page } }) => {
    await page.goto('/ustny')

    await expect(page.getByText('Brak materiałów')).toBeVisible()
  })
})
