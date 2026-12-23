import { describe, expect, it } from '@effect/vitest'
import {
  ContentUpload,
  UploadedPdf,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import {
  ByteSize,
  ContentAssetId,
  pdfMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import { DateTime, Schema } from 'effect'

import * as SourcePdfResponseMapper from './SourcePdfResponseMapper.js'

const assetId = ContentAssetId.make('0198a000-0000-7000-8000-000000000001')

describe('SourcePdfResponseMapper', () => {
  it('answers a requested upload with its address and expiry', () => {
    const response = SourcePdfResponseMapper.toResponse({
      assetId,
      uploadUrl: 'https://storage.example.com/upload',
      expiresAt: DateTime.makeUnsafe('2026-01-01T00:15:00.000Z'),
    })

    expect(response).toEqual({
      assetId,
      uploadUrl: 'https://storage.example.com/upload',
      expiresAt: '2026-01-01T00:15:00.000Z',
    })
    expect(Schema.is(ContentUpload)(response)).toBe(true)
  })

  it('answers a confirmed upload with the identifier and pages, not the storage key', () => {
    const response = SourcePdfResponseMapper.toPdfResponse({
      id: assetId,
      storageKey: 'content-assets/private',
      mediaType: pdfMediaType,
      size: ByteSize.make(1024),
      pageCount: DocumentPageCount.make(3),
    })

    expect(response).toEqual({ id: assetId, pageCount: 3 })
    expect(Schema.is(UploadedPdf)(response)).toBe(true)
  })
})
