// @vitest-environment jsdom
import { CatalogueDocumentMaterialNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Schema } from 'effect'
import React, { act } from 'react'
import { expect, test, vi } from 'vitest'

import { staffPage } from '../test/RouteHarness'
import { ReferenceWarnings } from './ReferenceWarnings'

const documentId = ReferenceDocumentId.make('50000000-0000-7000-8000-000000000001')

const page = staffPage('content', '/content')

const warnings = () =>
  [...document.querySelectorAll('[role="alert"]')].map(alert => alert.textContent)

test('an essential reference to a whole divided document is warned about', async () => {
  await page.render(() => (
    <>
      <ReferenceWarnings
        documentId={documentId}
        address={null}
        page={null}
        isCritical
        hasStructure
        pageCount={null}
      />
      <ReferenceWarnings
        documentId={documentId}
        address={null}
        page={null}
        isCritical={false}
        hasStructure
        pageCount={DocumentPageCount.make(6)}
      />
      <ReferenceWarnings
        documentId={documentId}
        address={null}
        page={null}
        isCritical
        hasStructure={false}
        pageCount={null}
      />
    </>
  ))

  expect(warnings()).toEqual([
    'Istotne powiązanie musi wskazywać jednostkę lub stronę, inaczej nie przejdzie weryfikacji.',
  ])
})

test('a unit the current edition lacks is warned about', async () => {
  page.api.mockImplementation(async () =>
    Response.json(
      Schema.encodeSync(CatalogueDocumentMaterialNotFound)(
        new CatalogueDocumentMaterialNotFound({
          type: 'catalogue_document_material_not_found',
          message: 'The current edition does not have this material.',
        }),
      ),
      { status: 404 },
    ),
  )

  await page.render(() => (
    <ReferenceWarnings
      documentId={documentId}
      address={DocumentSectionAddress.make('art:99')}
      page={null}
      isCritical
      hasStructure
      pageCount={null}
    />
  ))

  await vi.waitFor(async () => {
    await act(async () => {})
    expect(warnings()).toEqual(['Bieżące wydanie nie zawiera tej jednostki. Wybierz inną.'])
  })
})
