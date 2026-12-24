import { describe, expect, it } from '@effect/vitest'
import { Option } from 'effect'

import { pdfAsset, publishedDocument } from '../testing/SourceSamples.js'
import * as ReferenceDocumentResponseMapper from './ReferenceDocumentResponseMapper.js'

const file = {
  assetId: pdfAsset.id,
  title: 'Act',
  sourceUrl: 'https://example.org/act',
  pageCount: pdfAsset.pageCount,
}

describe('ReferenceDocumentResponseMapper', () => {
  it.each([
    { files: [], named: false },
    { files: [file], named: true },
  ])('names files only when a document has them: $named', ({ files, named }) => {
    const response = ReferenceDocumentResponseMapper.toResponse({
      ...publishedDocument(),
      files,
    })

    expect('files' in response).toBe(named)
    expect(response.description).toBeNull()
    expect(response.edition.effectiveFrom).toBe('2025-01-01T00:00:00.000Z')
    expect(response.edition).not.toHaveProperty('pdfAssetId')
  })

  it('writes a candidate without a PDF as null', () => {
    const { edition, id, code, kind, abbreviation, title } = publishedDocument()

    const candidate = {
      id,
      code,
      kind,
      abbreviation,
      title,
      editionLabel: edition.label,
      textKind: edition.textKind,
      availability: 'no_pdf' as const,
      pdf: Option.none(),
    }

    expect(ReferenceDocumentResponseMapper.toPackageCandidateResponse(candidate)).toEqual({
      ...candidate,
      pdf: null,
    })
  })
})
