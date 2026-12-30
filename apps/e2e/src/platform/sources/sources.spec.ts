import { readFile } from 'node:fs/promises'

import { expect } from '@playwright/test'
import { Schema } from 'effect'
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName } from 'pdf-lib'
import {
  onboardLearner,
  smallPathConfiguration,
  technicalConfiguration,
  test,
} from '~e2e/fixtures/platform/test'
import { alertsOn } from '~e2e/support/live-regions'
import { reportUnclearQuestion } from '~e2e/support/question-reports'

const structuralDesignBasis = 'Eurokod. Podstawy projektowania konstrukcji'

test('the sources page lists the path documents and a metadata-only standard shows its description and link', async ({
  onboarded: { page },
}) => {
  await page.goto('/start')
  await page.getByRole('link', { name: 'Źródła' }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: 'Źródła' })).toBeVisible()

  const buildingLaw = page.getByRole('link', { name: /Prawo budowlane/ })
  await expect(buildingLaw).toContainText('Ustawa')
  await expect(buildingLaw).toContainText('Dz.U. 2024 poz. 725 (t.j.)')

  await page.getByRole('link', { name: new RegExp(structuralDesignBasis) }).click()
  await expect(page.getByRole('heading', { level: 1, name: structuralDesignBasis })).toBeVisible()
  await expect(page.getByText(/Treść normy jest chroniona prawem autorskim/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Otwórz źródło zewnętrzne' })).toHaveAttribute(
    'href',
    'https://www.pkn.pl/',
  )
})

test('a structured statute opens with its table of contents, links to a provision and says when a linked unit is missing', async ({
  onboarded: { page },
}) => {
  await page.goto('/zrodla/prawo-budowlane')

  await page.getByRole('button', { name: 'Spis treści' }).click()
  const outline = page.getByRole('navigation', { name: 'Spis treści' })
  await expect(
    outline.getByRole('link', { name: /Prawa i obowiązki uczestników procesu budowlanego/ }),
  ).toBeVisible()

  await outline.getByRole('link', { name: 'Art. 17.', exact: true }).click()
  await expect(page).toHaveURL(/jednostka=art%3A17$/)
  const unit = page.locator('[data-highlighted="true"]')
  await expect(unit).toContainText('inspektor nadzoru inwestorskiego')
  await expect(unit).toBeInViewport()
  await expect
    .poll(() => unit.evaluate(element => element.getBoundingClientRect().top))
    .toBeGreaterThanOrEqual(
      await page.locator('header').evaluate(element => element.getBoundingClientRect().bottom),
    )

  await page.goto('/zrodla/prawo-budowlane?jednostka=art%3A999')
  await expect(alertsOn(page)).toContainText('W tym wydaniu nie ma jednostki art. 999.')
})

test('a pinned document edition stays open when the reader follows its outline', async ({
  onboarded: { page },
}) => {
  const editionId = '21000000-0000-7000-8000-000000000005'

  await page.goto(`/zrodla/prawo-budowlane?wydanie=${editionId}`)
  await expect(
    page.getByText('Prawo budowlane – wydanie demonstracyjne', { exact: false }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Spis treści' }).click()
  await page
    .getByRole('navigation', { name: 'Spis treści' })
    .getByRole('link', { name: 'Art. 37.', exact: true })
    .click()

  await expect(page).toHaveURL(new RegExp(`wydanie=${editionId}`))
  await expect(page.locator('[data-highlighted="true"]')).toContainText('czterech lat')
})

test('a regulation shows its table with merged header cells and the note under it', async ({
  onboarded: { page },
}) => {
  await page.goto('/zrodla/warunki-techniczne?jednostka=par%3A68%2Fust%3A1')

  const unit = page.locator('[data-highlighted="true"]')
  await expect(
    unit.getByRole('columnheader', { name: 'Minimalna szerokość użytkowa (m)' }),
  ).toHaveAttribute('colspan', '2')
  await expect(
    unit.getByRole('cell', { name: /^Budynki mieszkalne jednorodzinne i w zabudowie zagrodowej/ }),
  ).toBeVisible()
  await expect(unit.getByText(/W przypadku tych budynków szerokość użytkową biegu/)).toBeVisible()
})

test('a statute prints the markers of its source and the text that closes a list of points', async ({
  onboarded: { page },
}) => {
  await page.goto('/zrodla/prawo-budowlane?jednostka=art%3A18')

  const article = page.locator('[data-highlighted="true"]')
  await expect(article.getByRole('heading', { name: 'Art. 18.' })).toBeVisible()
  await expect(article.getByText('1.', { exact: true })).toBeVisible()
  await expect(article.getByText('5)', { exact: true })).toBeVisible()
  await expect(
    article.getByText('– przez osoby o odpowiednich kwalifikacjach zawodowych.'),
  ).toBeVisible()
})

test('a PDF-only statute opens in the viewer at the requested page and downloads where allowed', async ({
  onboarded: { page },
}) => {
  await page.goto('/zrodla/samorzady-zawodowe?strona=3')

  await expect(page.getByText('Strona 3 z 6', { exact: true })).toBeVisible()
  await expect(page.getByText(/Rozdział 1 · strona 3 z 6/)).toBeVisible()

  await page.getByRole('button', { name: 'Następna strona' }).click()
  await expect(page).toHaveURL(/strona=4$/)
  await expect(page.getByText(/Rozdział 1 · strona 4 z 6/)).toBeVisible()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Pobierz PDF' }).click()
  expect((await download).suggestedFilename()).toBe('samorzady-zawodowe.pdf')
})

test('a checked answer leads from its basis to the fragment, a related question and back to another article', async ({
  onboarded: { page },
}) => {
  await page.goto('/pisemny')
  await page.getByRole('link', { name: /Prawo budowlane/ }).click()
  await page.getByRole('link', { name: 'Zacznij naukę' }).click()
  await page.getByRole('button', { name: 'Zacznij sesję' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pytanie 1 z 8' })).toBeVisible()

  await page
    .getByRole('radiogroup', { name: 'Wybierz odpowiedź' })
    .getByRole('radio')
    .first()
    .click()
  await page.getByRole('button', { name: 'Sprawdź' }).click()
  await page.getByRole('button', { name: 'Pokaż więcej' }).click()

  await page
    .getByRole('region', { name: /^Podstawa: PB / })
    .getByRole('link')
    .first()
    .click()
  await expect(page).toHaveURL(/\/zrodla\/prawo-budowlane\?.*jednostka=art/)

  const fragment = page.locator('[data-highlighted="true"]')
  await expect(fragment).toBeInViewport()

  await fragment
    .getByRole('button', { name: /^Pytania na Twojej ścieżce \([1-9]\d*\)/ })
    .first()
    .click()

  const linkedQuestions = page.getByRole('dialog', { name: /^Pytania na Twojej ścieżce/ })
  await expect(linkedQuestions).toBeVisible()

  await linkedQuestions
    .getByRole('region', { name: /^Pytania pisemne \([1-9]\d*\)$/ })
    .getByRole('link')
    .first()
    .click()
  await expect(page).toHaveURL(/\/pisemny\/pytanie\//)
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport()

  const answers = page.getByRole('radiogroup', { name: 'Odpowiedzi' }).getByRole('radio')
  await expect(answers).toHaveCount(3)
  await expect(answers.and(page.locator('[data-tone="correct"]'))).toHaveCount(1)
  await expect(answers.and(page.locator('[data-tone="correct"]'))).toContainText(
    'Poprawna odpowiedź',
  )
  await expect(page.getByRole('region', { name: 'Wyjaśnienie' })).toBeVisible()
  await reportUnclearQuestion(page.getByRole('button', { name: 'Zgłoś błąd' }))

  await page.getByRole('button', { name: 'Dodaj do ulubionych' }).click()
  await expect(page.getByRole('button', { name: 'Usuń z ulubionych' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await page.getByRole('button', { name: 'Dodaj notatkę' }).click()
  const noteDialog = page.getByRole('dialog', { name: 'Twoja notatka' })
  await noteDialog.getByRole('textbox', { name: 'Treść notatki' }).fill('Sprawdzić w ustawie.')
  await noteDialog.getByRole('button', { name: 'Zapisz notatkę' }).click()
  await expect(noteDialog).toBeHidden()

  await page.reload()
  await expect(page.getByRole('button', { name: 'Usuń z ulubionych' })).toBeVisible()
  await page.getByRole('button', { name: 'Edytuj notatkę' }).click()
  await expect(
    page.getByRole('dialog', { name: 'Twoja notatka' }).getByRole('textbox'),
  ).toHaveValue('Sprawdzić w ustawie.')
  await page.keyboard.press('Escape')

  await page
    .getByRole('region', { name: /^Podstawa: PB / })
    .getByRole('link')
    .first()
    .click()
  await expect(page).toHaveURL(/\/zrodla\/prawo-budowlane\?.*jednostka=art/)

  await page.getByRole('button', { name: 'Spis treści' }).click()
  await page
    .getByRole('navigation', { name: 'Spis treści' })
    .getByRole('link', { name: 'Art. 54.', exact: true })
    .click()
  await expect(page).toHaveURL(/jednostka=art%3A54(?:&|$)/)
  await expect(page.locator('[data-highlighted="true"]')).toHaveAttribute('id', 'jednostka-art:54')
  await expect(page.locator('[data-highlighted="true"]')).toBeInViewport()

  await page.goto('/profil/zgloszenia')
  const report = page.getByRole('region', { name: 'Moje zgłoszenia' }).getByRole('listitem')
  await expect(report).toContainText('Karta pytania')
  await expect(report).toContainText('Pytanie pisemne')
})

test.describe('on a path with oral questions linked to sources', () => {
  test.use({ pathConfiguration: smallPathConfiguration })

  test('a learner reports from a read-only oral question card', async ({ onboarded: { page } }) => {
    await page.goto('/zrodla/prawo-budowlane?jednostka=art%3A22')
    await page
      .getByRole('button', { name: /^Pytania na Twojej ścieżce \(\d+\): art\. 22$/ })
      .click()
    await page
      .getByRole('dialog', { name: /^Pytania na Twojej ścieżce/ })
      .getByRole('region', { name: /^Pytania ustne/ })
      .getByRole('link')
      .first()
      .click()
    await expect(page).toHaveURL(/\/ustny\/pytanie\//)
    await reportUnclearQuestion(page.getByRole('button', { name: 'Zgłoś błąd' }))

    await page.goto('/profil/zgloszenia')
    const report = page.getByRole('region', { name: 'Moje zgłoszenia' }).getByRole('listitem')
    await expect(report).toContainText('Karta pytania')
    await expect(report).toContainText('Pytanie ustne')
  })
})

test('the PDF package selects the downloadable documents, keeps a reordering after a reload and downloads them merged in order', async ({
  onboarded: { page },
}) => {
  await page.goto('/zrodla')
  await page.getByRole('link', { name: 'Ujednolicone akty prawne' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Ujednolicone akty prawne' }),
  ).toBeVisible()

  await expect(page.getByRole('checkbox', { name: /Prawo budowlane/ })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: /samorządach zawodowych/ })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: /Warunki techniczne/ })).toBeDisabled()
  await expect(
    page.getByRole('checkbox', { name: /Warunki techniczne/ }),
  ).toHaveAccessibleDescription('Tego dokumentu nie można pobrać.')
  await expect(page.getByRole('checkbox', { name: /Eurokod/ })).toHaveAccessibleDescription(
    'Dostępny jest tylko opis tego dokumentu.',
  )
  await expect(page.getByText('Dokumenty: 2 · Liczba stron: 18')).toBeVisible()

  const order = page.getByRole('list', { name: 'Kolejność dokumentów w pakiecie' })
  await page.getByRole('button', { name: 'Przesuń wyżej: USZ' }).click()
  await expect(order.getByRole('listitem').first()).toContainText('USZ')

  await page.reload()
  await expect(order.getByRole('listitem').first()).toContainText('USZ')

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Pobierz pakiet PDF' }).click()
  const file = await download

  expect(file.suggestedFilename()).toMatch(/^InzynierPRO-KB-[A-Z]+-[A-Z]+-\d{4}-\d{2}-\d{2}\.pdf$/)

  const merged = await PDFDocument.load(await readFile(await file.path()))
  const widths = merged.getPages().map(pdfPage => Math.round(pdfPage.getWidth()))

  expect(widths).toEqual([...Array<number>(10).fill(595), ...Array<number>(8).fill(420)])

  const outline = merged.catalog.lookup(PDFName.of('Outlines'), PDFDict)
  const first = outline.lookup(PDFName.of('First'), PDFDict)
  const second = first.lookup(PDFName.of('Next'), PDFDict)

  expect(first.lookup(PDFName.of('Title'), PDFHexString).decodeText()).toContain(
    'samorządach zawodowych',
  )
  expect(second.lookup(PDFName.of('Title'), PDFHexString).decodeText()).toBe(
    'Ustawa z dnia 7 lipca 1994 r. — Prawo budowlane',
  )
  expect(first.lookup(PDFName.of('Dest'), PDFArray).get(0)).toEqual(merged.getPage(2).ref)
  expect(second.lookup(PDFName.of('Dest'), PDFArray).get(0)).toEqual(merged.getPage(9).ref)
})

test('official files in an editorial edition fit the source page and download by title', async ({
  onboarded: { page },
}) => {
  const title =
    'Zmiana: Ustawa o szczególnych zasadach przygotowania i realizacji strategicznych inwestycji w zakresie potrzeb obronności państwa'

  const assetId = '10000000-0000-7000-8000-000000000011'
  const sourceUrl = 'https://eli.gov.pl/eli/DU/2025/1080/ogl'
  await page.goto('/zrodla')
  const pdfUrl = new URL('/official-amendment.pdf', page.url()).href

  await page.context().route('**/api/v1/sources/paths/*/documents/prawo-budowlane', async route => {
    const response = await route.fetch()
    const body = Schema.decodeUnknownSync(Schema.JsonObject)(await response.json())
    const document = Schema.decodeUnknownSync(Schema.JsonObject)(body.document)
    const edition = Schema.decodeUnknownSync(Schema.JsonObject)(document.edition)

    await route.fulfill({
      response,
      json: {
        document: {
          ...document,
          edition: {
            ...edition,
            textKind: 'editorial_consolidation',
            availability: 'pdf_only',
          },
          files: [{ assetId, title, sourceUrl, pageCount: 1 }],
        },
      },
    })
  })
  await page.context().route('**/prawo-budowlane/pdf/download', route =>
    route.fulfill({
      json: {
        url: 'https://example.com/base.pdf',
        files: [{ assetId, title, sourceUrl, url: pdfUrl }],
      },
    }),
  )
  await page.route(pdfUrl, route =>
    route.fulfill({
      contentType: 'application/pdf',
      headers: { 'content-disposition': 'attachment; filename="nowelizacja.pdf"' },
      body: 'PDF fixture',
    }),
  )

  await page.getByRole('link', { name: /Prawo budowlane/ }).click()

  const file = page
    .getByRole('group', { name: 'Oficjalne pliki PDF' })
    .getByRole('button', { name: title })

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 812 })
    await expect(file).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }

  await expect(page.getByRole('button', { name: 'Pobierz PDF', exact: true })).toHaveCount(0)
  const download = page.waitForEvent('download')
  await file.click()
  expect((await download).suggestedFilename()).toBe('nowelizacja.pdf')
})

const sessionLists = [
  {
    session: 'spring',
    examSessionId: technicalConfiguration.examSessionId,
    acts: 'Wykaz aktów prawnych jest aktualny na Twoją sesję',
    standards: /Normy: aktualne na Twoją sesję/,
  },
  {
    session: 'autumn',
    examSessionId: '90000000-0000-7000-8000-000000000003',
    acts: 'Wykaz aktów prawnych jest aktualny na Twoją sesję',
    standards: null,
  },
  {
    session: 'not yet listed',
    examSessionId: '90000000-0000-7000-8000-000000000005',
    acts: 'Wykaz aktów prawnych na Twoją sesję nie został jeszcze opublikowany',
    standards: null,
  },
]

for (const { session, examSessionId, acts, standards } of sessionLists) {
  test(`a learner of the ${session} session sees whether their lists are current`, async ({
    visitor: page,
  }) => {
    await onboardLearner(page, { ...technicalConfiguration, examSessionId })
    await page.goto('/zrodla')

    await expect(alertsOn(page).getByText(acts, { exact: true })).toBeVisible()
    await expect(page.getByText(/^Normy:/)).toHaveCount(standards === null ? 0 : 1)

    if (standards !== null) {
      await expect(page.getByText(standards)).toBeVisible()
    }
  })
}
