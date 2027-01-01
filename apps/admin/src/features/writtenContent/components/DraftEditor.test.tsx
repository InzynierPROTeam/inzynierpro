// @vitest-environment jsdom
import type { WrittenRevision } from '@inzpro/api-contracts/modules/written-content/responses'
import { contentEditPermission, contentVerifyPermission } from '@inzpro/domain/common/permission'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { contentCatalogueKeys } from '@inzpro/queries/modules/content-catalogue/keys'
import React, { act, useEffect, useState } from 'react'
import { expect, test, vi } from 'vitest'
import { button, press, type, userId } from '~admin/features/content/test/RouteHarness'
import { selectedChoiceRequest } from '~admin/lib/choice-requests'

import { questionPage, revision } from '../test/QuestionRouteHarness'
import { DraftEditor } from './DraftEditor'

const documentId = ReferenceDocumentId.make('50000000-0000-7000-8000-000000000001')

const page = questionPage()

let receive: (next: WrittenRevision) => void

const Editor = () => {
  const [current, setCurrent] = useState(() => revision())

  useEffect(() => {
    receive = setCurrent
  }, [])

  return (
    <DraftEditor
      revision={current}
      documentId={documentId}
      publishedRevisionId={null}
      discardWarning="Wersja robocza zniknie."
    />
  )
}

const bodyField = () => document.querySelector<HTMLTextAreaElement>('textarea[name="body"]')!

const answerField = (number: number) =>
  document.querySelector<HTMLTextAreaElement>(`textarea[aria-label="Odpowiedź ${number}"]`)!

const kindField = () =>
  [...document.querySelectorAll<HTMLElement>('[role="combobox"]')].find(
    element => element.textContent === 'Podstawa prawna',
  )!

const option = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(
    element => element.textContent === name,
  )!

test('a newer draft replaces the unsaved fields only when asked', async () => {
  await page.render(Editor, contentEditPermission)
  await type(bodyField(), 'Moja niezapisana treść')

  await act(async () => receive(revision({ version: 2, body: 'Treść druga' })))

  expect(bodyField().value).toBe('Moja niezapisana treść')

  await press('Wczytaj najnowszą')

  expect(bodyField().value).toBe('Treść druga')
  expect(button('Wczytaj najnowszą')).toBeUndefined()
})

test('an untouched editor follows a newer draft', async () => {
  await page.render(Editor, contentEditPermission)

  await act(async () => receive(revision({ version: 2, body: 'Treść druga' })))

  expect(bodyField().value).toBe('Treść druga')
  expect(button('Wczytaj najnowszą')).toBeUndefined()
})

test('saving over a newer draft states the version the editor started from', async () => {
  await page.render(Editor, contentEditPermission)
  await type(bodyField(), 'Moja niezapisana treść')
  await act(async () => receive(revision({ version: 2, body: 'Treść druga' })))

  await press('Zapisz wersję roboczą')

  await vi.waitFor(() => expect(page.api).toHaveBeenCalledOnce())

  expect(await page.sentPayload()).toMatchObject({
    version: 1,
    body: 'Moja niezapisana treść',
    answers: [
      { text: 'Pierwsza', isCorrect: true },
      { text: 'Druga', isCorrect: false },
      { text: 'Trzecia', isCorrect: false },
    ],
    explanation: { version: 1, doc: { type: 'doc', content: [{ type: 'paragraph' }] } },
  })
})

test('answers that read the same are not saved', async () => {
  await page.render(Editor, contentEditPermission)
  await type(answerField(2), ' Pierwsza ')

  await press('Zapisz wersję roboczą')

  expect(document.body.textContent).toContain('Odpowiedzi muszą się różnić.')
  expect(page.api).not.toHaveBeenCalled()
})

test('a reference added to the draft is saved as an essential basis in the question document', async () => {
  await page.render(Editor, contentEditPermission)
  page.preload(
    contentCatalogueKeys.listContentDocuments(userId, selectedChoiceRequest(documentId)),
    { data: [], meta: { total: 0, page: 1, limit: 20, offset: 0 } },
  )

  await press('Dodaj powiązanie')
  await press('Zapisz wersję roboczą')

  await vi.waitFor(async () =>
    expect(await page.sentPayload()).toMatchObject({
      references: [
        { documentId, address: null, page: null, kind: 'direct_basis', isCritical: true },
      ],
    }),
  )
})

test('a reference to a related topic cannot be essential', async () => {
  await page.render(Editor, contentEditPermission)
  page.preload(
    contentCatalogueKeys.listContentDocuments(userId, selectedChoiceRequest(documentId)),
    { data: [], meta: { total: 0, page: 1, limit: 20, offset: 0 } },
  )

  await press('Dodaj powiązanie')

  expect(document.body.textContent).toContain('Istotne dla poprawności')

  await act(async () => kindField().click())
  await act(async () => option('Powiązany temat').click())

  expect(document.body.textContent).not.toContain('Istotne dla poprawności')

  await press('Zapisz wersję roboczą')

  await vi.waitFor(async () =>
    expect(await page.sentPayload()).toMatchObject({
      references: [{ documentId, kind: 'topic', isCritical: false }],
    }),
  )
})

test('a draft with unsaved changes cannot be verified', async () => {
  await page.render(Editor, contentEditPermission, contentVerifyPermission)

  expect(button('Zweryfikuj')?.disabled).toBe(false)

  await type(bodyField(), 'Moja niezapisana treść')

  expect(button('Zweryfikuj')?.disabled).toBe(true)
})

test('saves an explicit difficulty and leaves unknown importance unset', async () => {
  await page.render(Editor, contentEditPermission)
  const difficulty = document.querySelector<HTMLElement>('[aria-label="Trudność"]')!
  await act(async () => difficulty.click())
  await act(async () => option('2').click())
  await press('Zapisz wersję roboczą')
  await vi.waitFor(async () =>
    expect(await page.sentPayload()).toMatchObject({
      classification: { difficulty: 2, importance: [] },
    }),
  )
})

test('shows MCP provenance and the specific reason a draft needs correction', async () => {
  await page.render(Editor, contentEditPermission)
  await act(async () =>
    receive(
      revision({
        review: {
          origin: 'mcp',
          clientId: 'client-382',
          guidelinesVersions: [],
          reasons: ['Uzupełnij wyjątek.'],
          quotes: [],
          noChecksReason: null,
        },
      }),
    ),
  )
  expect(document.body.textContent).toContain('client-382')
  expect(document.body.textContent).toContain('Uzupełnij wyjątek.')
})

test('shows why a draft is held and releases it with how it was resolved', async () => {
  await page.render(Editor, contentVerifyPermission)
  await act(async () => receive(revision({ blocker: 'Brak źródła.', verification: null })))

  expect(document.body.textContent).toContain('Brak źródła.')
  expect(button('Zweryfikuj')?.disabled).toBe(true)

  await type(
    document.querySelector<HTMLTextAreaElement>('[role="alert"] textarea')!,
    'Znaleziono przepis.',
  )
  await press('Zwolnij blokadę')

  await vi.waitFor(async () =>
    expect(await page.sentPayload()).toMatchObject({ reason: 'Znaleziono przepis.' }),
  )
})
