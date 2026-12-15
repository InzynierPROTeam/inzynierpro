// @vitest-environment jsdom
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { adminSourcesKeys } from '@inzpro/queries/modules/admin-sources/keys'
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'
import { staffPage, userId, press } from '~admin/features/content/test/RouteHarness'
import { m } from '~admin/paraglide/messages.js'

import { doc, documentId, query, meta } from '../test/documents'
import { DocumentSection } from './DocumentSection'
import { EditionsTable } from './EditionsTable'

const page = staffPage('sources/$documentId', '/sources/' + documentId)

test('a document keeps its ELI identifier and links to its unpublished edition', async () => {
  const params = { documentId }
  const id = '21000000-0000-7000-8000-000000000001'
  page.preload(adminSourcesKeys.getDocument(userId, { params }), doc)
  page.preload(adminSourcesKeys.listEditions(userId, { params, query }), {
    data: [{ id, documentId, label: 'Projekt', publishedAt: null, availability: 'metadata_only' }],
    meta,
  })
  await page.render(
    () => (
      <>
        <DocumentSection />
        <EditionsTable />
      </>
    ),
    sourcesManagePermission,
  )
  expect(Array.from(document.querySelectorAll('input'), input => input.value)).toContain(
    doc.eliIdentifier,
  )
  expect(document.querySelector('tbody a')?.getAttribute('href')).toContain(id)
  expect(document.body.textContent).toContain(m['sources.draft']())
})

test('clearing an ELI identifier updates the selected document', async () => {
  page.preload(adminSourcesKeys.getDocument(userId, { params: { documentId } }), doc)
  await page.render(DocumentSection, sourcesManagePermission)

  const eli = Array.from(document.querySelectorAll('input')).find(
    input => input.value === doc.eliIdentifier,
  )!

  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(eli, '')
    eli.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await press(m['sources.save']())
  await vi.waitFor(async () =>
    expect(await page.sentPayload()).toMatchObject({ eliIdentifier: null, title: doc.title }),
  )
  expect(
    page.api.mock.calls.some(
      ([url, init]) => init?.method === 'PUT' && String(url).endsWith('/documents/' + documentId),
    ),
  ).toBe(true)
})
