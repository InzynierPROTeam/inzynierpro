import { describe, expect, it } from '@effect/vitest'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Option } from 'effect'

import * as Catalogue from '../testing/CataloguePorts.js'
import * as ReferenceCatalogueResponseMapper from './ReferenceCatalogueResponseMapper.js'

const id = (suffix: number) => `00000000-0000-7000-8000-${String(suffix).padStart(12, '0')}`

const document = {
  id: ReferenceDocumentId.make(id(1)),
  abbreviation: 'PB',
  title: 'Prawo budowlane',
  paths: [],
}

const edition = { id: DocumentEditionId.make(id(2)), label: 'Current' }

describe('ReferenceCatalogueResponseMapper', () => {
  it('shows a document with or without its current edition', () => {
    expect(
      ReferenceCatalogueResponseMapper.toContentDocumentResponse({
        ...document,
        currentEdition: Option.some({ ...edition, hasStructure: true, pageCount: Option.none() }),
      }),
    ).toEqual({
      ...document,
      currentEdition: { ...edition, hasStructure: true, pageCount: null },
    })
    expect(
      ReferenceCatalogueResponseMapper.toContentDocumentResponse({
        ...document,
        currentEdition: Option.none(),
      }),
    ).toEqual({ ...document, currentEdition: null })
  })

  it('shows the units of a fragment in their given order', () => {
    const response = ReferenceCatalogueResponseMapper.toDocumentFragmentResponse(
      {
        edition,
        sections: [Catalogue.sectionAt('art:5'), Catalogue.sectionAt('art:5/ust:1', 'art:5')],
      },
      new Map(),
    )

    expect(response.edition).toEqual(edition)
    expect(response.sections.map(section => [section.address, section.parentAddress])).toEqual([
      ['art:5', null],
      ['art:5/ust:1', 'art:5'],
    ])
  })
})
