import {
  DraftReference,
  ReferenceVerification,
} from '@inzpro/api-contracts/modules/learning-content/requests'
import {
  EditionTree,
  SourceEdition,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import type { CookieJar } from '@inzpro/testing/cookie-jar'
import { expect, type Page } from '@playwright/test'
import { Schema } from 'effect'
import { adminUrl, apiUrl } from '~e2e/environment'
import {
  prepareContentDocument,
  publishQuestion,
  verifyQuestionDraft,
} from '~e2e/fixtures/admin/content'
import { createStaffAccount } from '~e2e/fixtures/admin/staff'
import { test } from '~e2e/fixtures/admin/test'
import { shareSession } from '~e2e/fixtures/shared/browser'
import { expectNoSidewaysScroll } from '~e2e/support/admin-content'

const fixtureAct = 'DU/2025/9996'
const baseLabel = 'Dz.U. 2025 poz. 9996'
const amendedLabel = 'tekst ujednolicony wg wykazu, stan na 2025-06-01'

const importAndPublish = async (page: Page, jar: CookieJar, label: string, amendment?: string) => {
  await page.goto('/zrodla')
  await page.getByRole('link', { name: 'Dodaj z ELI' }).click()
  await page.getByRole('textbox', { name: 'Link lub identyfikator ELI' }).fill(fixtureAct)

  if (amendment) {
    await page.getByRole('combobox', { name: 'Tryb nowelizacji' }).click()
    await page.getByRole('option', { name: 'Zmiany wskazane w wykazie' }).click()
    await page.getByLabel('Stan prawny na dzień').fill('2025-06-01')
    await page
      .getByRole('textbox', { name: 'Przepisy zmieniające (po jednym w wierszu)' })
      .fill(amendment)
  }

  await page.getByRole('button', { name: 'Rozpocznij import' }).click()
  await expect(page.getByText('Import aktu DU/2025/9996 zakończony.')).toBeVisible()
  await page.getByRole('link', { name: 'Otwórz wydanie' }).click()
  await expect(page.getByRole('heading', { name: label })).toBeVisible()

  const editionUrl = page.url()
  const id = new URL(editionUrl).pathname.split('/').filter(Boolean).at(-1)!
  const sectionsUrl = `${apiUrl}/api/v1/admin/sources/editions/${id}/sections`
  const tree = Schema.decodeUnknownSync(EditionTree)(await (await jar.fetch(sectionsUrl)).json())
  const [warning] = tree.warnings
  const [unit] = tree.sections

  expect(warning?.kind).toBe('article_count_mismatch')
  expect(unit?.address).toBe('art:1')

  const correction = await jar.fetch(sectionsUrl, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      ...unit,
      originalAddress: unit!.address,
      position: 1,
      content: unit!.content?.content ?? null,
      warning: { buildId: warning!.buildId, index: warning!.index },
    }),
  })

  expect(correction.ok, await correction.clone().text()).toBe(true)
  await page.reload()

  await page.getByRole('link', { name: 'Przegląd wydania' }).click()
  await expect(page.getByRole('heading', { name: 'Zgłoszenia' })).toBeVisible()
  await page.getByRole('link', { name: 'Przegląd wydania' }).click()
  await page.getByRole('button', { name: 'Opublikuj wydanie' }).click()
  await expect(page.getByText(/Przegląd wydania · Rozwiązane/)).toBeVisible()
  await page.goto(editionUrl)
  await page.getByRole('button', { name: 'Ustaw jako bieżące' }).click()
  await expect(page.getByText('Bieżące wydanie', { exact: true })).toBeVisible()

  return id
}

test('a fragment decision resolves both reference checks after an amended edition becomes current', async ({
  visitor: page,
}) => {
  const staff = await createStaffAccount(
    'staff',
    'sources:manage',
    'work_items:handle',
    'content:edit',
    'content:verify',
    'content:publish',
  )

  await shareSession(page, staff.jar, adminUrl)
  const baseId = await importAndPublish(page, staff.jar, baseLabel)
  const response = await staff.jar.fetch(`${apiUrl}/api/v1/admin/sources/editions/${baseId}`)

  expect(response.ok, await response.clone().text()).toBe(true)

  const base = Schema.decodeUnknownSync(SourceEdition)(await response.json())
  const target = await prepareContentDocument(6)

  const references = [
    {
      documentId: base.documentId,
      address: Schema.decodeSync(DraftReference.fields.address)('art:1'),
      page: null,
      kind: 'direct_basis',
      isCritical: true,
    },
  ] as const

  const verification = {
    kind: 'sources',
    references: [
      {
        position: ReferenceVerification.fields.position.make(1),
        editionId: base.id,
        reasoning: 'Art. 1 określa zakres ustawy.',
      },
    ],
  } as const

  await publishQuestion(staff.jar, target, 'Co określa ustawa testowa?', references, verification)
  await publishQuestion(
    staff.jar,
    target,
    'Czego dotyczy art. 1 ustawy testowej?',
    references,
    verification,
  )

  const waiting = await verifyQuestionDraft(
    staff.jar,
    target,
    'Co reguluje art. 1 ustawy testowej?',
    references,
    verification,
  )

  await importAndPublish(page, staff.jar, amendedLabel, 'DU/2025/9997 art.4')

  await page.goto(`/tresci/pytania-pisemne/${waiting.questionId}`)
  await expect(page.getByText(/Zweryfikuj tę wersję ponownie/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Opublikuj', exact: true })).toBeDisabled()

  await page.goto('/zgloszenia?kind=reference_check&status=open')
  const rows = page.getByRole('link', { name: /Kontrola referencji/ })

  await expect(rows).toHaveCount(2)
  const otherCheck = await rows.last().getAttribute('href')

  expect(otherCheck).toBeTruthy()

  await rows.first().click()
  await expect(page.getByText('Ustawa określa zasady ochrony.')).toBeVisible()
  await expect(page.getByText('Ustawa określa zakres ochrony.')).toBeVisible()

  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 812 })
    await expectNoSidewaysScroll(page)
  }

  const decision = 'Zmiana sformułowania nie wpływa na odpowiedź.'
  await page.getByRole('button', { name: 'Brak wpływu na poprawność' }).click()
  const modal = page.getByRole('dialog', { name: 'Brak wpływu na poprawność' })

  await modal.getByRole('textbox', { name: 'Uzasadnienie' }).fill(decision)
  await modal.getByRole('button', { name: 'Zapisz', exact: true }).click()
  await expect(page.getByText(/Kontrola referencji · Rozwiązane/)).toBeVisible()

  await page.goto(otherCheck!)
  await expect(page.getByText(/Kontrola referencji · Rozwiązane/)).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'Historia' }).getByText(decision, { exact: true }),
  ).toBeVisible()
})
