// @vitest-environment jsdom
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { adminSourcesKeys } from '@inzpro/queries/modules/admin-sources/keys'
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { staffPage, userId, press, button } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { EditionSection } from './EditionSection'
import { StructureSection } from './StructureSection'

const editionId = DocumentEditionId.make('21000000-0000-7000-8000-000000000001')
const documentId = ReferenceDocumentId.make('20000000-0000-7000-8000-000000000001')
const page = staffPage('sources/editions/$editionId', '/sources/editions/' + editionId)
const params = { editionId }
const key = adminSourcesKeys.getEdition(userId, { params })

const draft = {
  id: editionId,
  documentId,
  label: 'Projekt',
  publishedAt: null,
  effectiveFrom: '2024-05-15T22:00:00.000Z',
  stateDate: '2024-01-08T23:00:00.000Z',
  externalUrl: 'https://example.org/',
  baseText: null,
  amendingProvisions: [],
  textKind: 'original',
  availability: 'metadata_only',
  downloadable: false,
  pdf: null,
  pdfAssetId: null,
}

test('editing a label while the document loads preserves both Warsaw dates and locks publication', async () => {
  page.preload(key, draft)
  await page.render(EditionSection, sourcesManagePermission)
  expect(
    Array.from(
      document.querySelectorAll<HTMLInputElement>('input[type=date]'),
      input => input.value,
    ),
  ).toEqual(['2024-05-16', '2024-01-09'])
  const label = document.querySelector<HTMLInputElement>('input[type=text]')!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(
      label,
      'Projekt II',
    )
    label.dispatchEvent(new Event('input', { bubbles: true }))
  })
  expect(button(m['sources.publish']())?.disabled).toBe(true)
  await press(m['sources.saveEdition']())
  await vi.waitFor(async () =>
    expect(await page.sentPayload()).toMatchObject({
      label: 'Projekt II',
      effectiveFrom: draft.effectiveFrom,
      stateDate: draft.stateDate,
    }),
  )
})

test('published metadata has no content editor or download option and shows current status', async () => {
  page.preload(key, { ...draft, publishedAt: draft.effectiveFrom })
  page.preload(adminSourcesKeys.getDocument(userId, { params: { documentId } }), {
    title: 'Dokument',
    currentEditionId: editionId,
  })
  await page.render(EditionSection, sourcesManagePermission)
  expect(document.body.textContent).toContain('2024-05-16')
  expect(document.body.textContent).toContain(m['sources.current']())
  expect(button(m['sources.makeCurrent']())).toBeUndefined()
  expect(document.querySelector('input[type=file]')).toBeNull()
  expect(document.querySelector('[role=checkbox]')?.hasAttribute('data-disabled')).toBe(true)
})

test('removing the attached PDF prevents downloading it', async () => {
  page.preload(key, {
    ...draft,
    availability: 'pdf_only',
    pdfAssetId: '22000000-0000-7000-8000-000000000001',
    pdf: { url: 'https://example.org/doc.pdf', pageCount: 12 },
  })
  await page.render(EditionSection, sourcesManagePermission)
  expect(document.querySelector('a[href="https://example.org/doc.pdf"]')).toBeTruthy()
  await press(m['sources.remove']())
  expect(document.querySelector('a[href="https://example.org/doc.pdf"]')).toBeNull()
  expect(document.querySelector('[role=checkbox]')?.hasAttribute('data-disabled')).toBe(true)
})

test('an edition with no sections displays the empty structure state', async () => {
  page.preload(adminSourcesKeys.getEditionSections(userId, { params }), { sections: [] })
  await page.render(() => <StructureSection />, sourcesManagePermission)
  expect(document.body.textContent).toContain(m['sources.noStructure']())
})

test('a published edition can replace the current one', async () => {
  page.preload(key, { ...draft, publishedAt: draft.effectiveFrom })
  page.preload(adminSourcesKeys.getDocument(userId, { params: { documentId } }), {
    title: 'Dokument',
    currentEditionId: null,
  })
  await page.render(EditionSection, sourcesManagePermission)
  await press(m['sources.makeCurrent']())
  await vi.waitFor(() =>
    expect(
      page.api.mock.calls.some(
        ([url, init]) =>
          init?.method === 'POST' && String(url).endsWith('/editions/' + editionId + '/current'),
      ),
    ).toBe(true),
  )
})

test('published status remains visible while the document is loading', async () => {
  page.preload(key, { ...draft, publishedAt: draft.effectiveFrom })
  await page.render(EditionSection, sourcesManagePermission)
  expect(document.body.textContent).toContain(m['sources.published']())
  expect(button(m['sources.makeCurrent']())).toBeUndefined()
})
