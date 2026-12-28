import { describe, expect, it } from '@effect/vitest'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Option } from 'effect'

import * as Catalogue from '../testing/CataloguePorts.js'
import * as CatalogueToolMapper from './CatalogueToolMapper.js'

const fragment = {
  documentId: ReferenceDocumentId.make('30000000-0000-7000-8000-000000000003'),
  documentAbbreviation: 'PB',
  editionId: Catalogue.edition.id,
  address: DocumentSectionAddress.make('art:5'),
  title: Option.none(),
}

describe('CatalogueToolMapper', () => {
  it('cuts the excerpt of a unit to its limit', () => {
    const long = 'a'.repeat(CatalogueToolMapper.excerptLength * 2)

    const match = CatalogueToolMapper.toFragmentMatch({
      ...fragment,
      content: Option.some(paragraphs(long)),
    })

    expect(match.excerpt).toHaveLength(CatalogueToolMapper.excerptLength)
  })

  it('leaves the text of a heading without content empty', () => {
    expect(CatalogueToolMapper.toFragmentUnit(Catalogue.sectionAt('art:5'))).toMatchObject({
      address: 'art:5',
      parentAddress: null,
      markdown: '',
    })
  })
})
