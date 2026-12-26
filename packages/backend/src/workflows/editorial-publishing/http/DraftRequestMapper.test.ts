import { describe, expect, it } from '@effect/vitest'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Option } from 'effect'

import * as DraftRequestMapper from './DraftRequestMapper.js'

const documentId = ReferenceDocumentId.make('0190a000-0000-7000-8000-000000000001')
const address = DocumentSectionAddress.make('art:1')

describe('DraftRequestMapper', () => {
  it('reads an address and a page that are not set as absent', () => {
    const reference = { documentId, kind: 'direct_basis', isCritical: false } as const

    expect(
      DraftRequestMapper.toDraftReferences([
        { ...reference, address: null, page: null },
        { ...reference, address, page: null },
      ]),
    ).toEqual([
      { ...reference, address: Option.none(), page: Option.none() },
      { ...reference, address: Option.some(address), page: Option.none() },
    ])
  })
})
