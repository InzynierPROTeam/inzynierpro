import { describe, expect, it } from '@effect/vitest'
import { DateTime } from 'effect'

import * as LearningContentResponseMapper from './LearningContentResponseMapper.js'

describe('the learning content response mapper', () => {
  it('states an upload expiry as a UTC ISO time', () => {
    // SAFETY: the brands of an issued upload do not affect the mapping.
    const upload = {
      assetId: '60000000-0000-7000-8000-000000000001',
      uploadUrl: 'https://files.example/upload',
      expiresAt: DateTime.makeUnsafe('2026-01-01T12:00:00.000Z'),
    } as never

    expect(LearningContentResponseMapper.toContentUploadResponse(upload).expiresAt).toBe(
      '2026-01-01T12:00:00.000Z',
    )
  })
})
