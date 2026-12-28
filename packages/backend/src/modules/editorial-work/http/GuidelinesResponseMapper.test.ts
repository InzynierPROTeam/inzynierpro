import { describe, expect, it } from '@effect/vitest'
import { GuidelinesVersion } from '@inzpro/api-contracts/modules/editorial-guidelines/responses'
import { Option, Schema } from 'effect'

import { guidelinesVersion } from '../testing/GuidelinesSamples.js'
import * as GuidelinesResponseMapper from './GuidelinesResponseMapper.js'

describe('GuidelinesResponseMapper', () => {
  it('answers with the shape of the contract, also without an author', () => {
    const response = GuidelinesResponseMapper.toResponse({
      ...guidelinesVersion(1),
      authorName: Option.none(),
    })

    expect(Schema.is(GuidelinesVersion)(response)).toBe(true)
    expect(response).toMatchObject({
      number: 1,
      authorName: null,
      createdAt: '2026-06-01T10:00:00.000Z',
    })
  })
})
