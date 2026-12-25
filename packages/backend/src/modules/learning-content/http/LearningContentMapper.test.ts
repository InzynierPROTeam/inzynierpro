import { describe, expect, it } from '@effect/vitest'
import { DateTime, Option } from 'effect'

import * as LearningContentMapper from './LearningContentMapper.js'

describe('the learning content mapper', () => {
  it('states an upload expiry as a UTC ISO time', () => {
    // SAFETY: the brands of an issued upload do not affect the mapping.
    const upload = {
      assetId: '60000000-0000-7000-8000-000000000001',
      uploadUrl: 'https://files.example/upload',
      expiresAt: DateTime.makeUnsafe('2026-01-01T12:00:00.000Z'),
    } as never

    expect(LearningContentMapper.toContentUploadDto(upload).expiresAt).toBe(
      '2026-01-01T12:00:00.000Z',
    )
  })

  it('reads a missing address and page of a draft reference as absent', () => {
    // SAFETY: only the address and the page are converted.
    const references = [{ position: 1, address: null, page: 4 }] as never

    expect(LearningContentMapper.toDraftReferences(references)).toStrictEqual([
      { position: 1, address: Option.none(), page: Option.some(4) },
    ])
  })
})
