import { describe, expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Option } from 'effect'

import * as CompatibilityPolicy from './CompatibilityPolicy.js'

const read = Uuid.make('40000000-0000-7000-8000-000000000001')

const newer = Uuid.make('40000000-0000-7000-8000-000000000002')

const source = {
  documentId: ReferenceDocumentId.make('40000000-0000-7000-8000-000000000003'),
  editionId: DocumentEditionId.make('40000000-0000-7000-8000-000000000004'),
  currentEditionId: DocumentEditionId.make('40000000-0000-7000-8000-000000000005'),
  address: DocumentSectionAddress.make('art:5'),
  changed: false,
}

const same = Option.some({ readRevisionId: read, currentRevisionId: read })

describe('CompatibilityPolicy', () => {
  it('asks for no check when nothing the proposal used has changed', () => {
    expect(CompatibilityPolicy.needsCompatibilityCheck(same, [source])).toBe(false)
    expect(CompatibilityPolicy.needsCompatibilityCheck(Option.none(), [])).toBe(false)
  })

  it('asks for a check when the question has a newer revision than the one read', () => {
    const basis = Option.some({ readRevisionId: read, currentRevisionId: newer })

    expect(CompatibilityPolicy.needsCompatibilityCheck(basis, [])).toBe(true)
  })

  it('asks for a check when a cited unit has changed', () => {
    const changed = { ...source, changed: true }

    expect(CompatibilityPolicy.needsCompatibilityCheck(same, [source, changed])).toBe(true)
  })
})
