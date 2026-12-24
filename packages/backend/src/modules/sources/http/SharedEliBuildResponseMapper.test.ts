import { describe, expect, it } from '@effect/vitest'
import { Option } from 'effect'

import { amendingId } from '../testing/EliSamples.js'
import { address, buildId, warning } from '../testing/SourceSamples.js'
import * as SharedEliBuildResponseMapper from './SharedEliBuildResponseMapper.js'

const change = { identifier: amendingId, article: '1', point: '2', address: address('art:1') }

describe('SharedEliBuildResponseMapper', () => {
  it.each([
    { instruction: Option.some('text'), written: { ...change, instruction: 'text' } },
    { instruction: Option.none<string>(), written: change },
  ])('writes the instruction of a change only when it is known', ({ instruction, written }) => {
    expect(SharedEliBuildResponseMapper.toChangeResponse({ ...change, instruction })).toEqual(
      written,
    )
  })

  it('writes a warning without what it does not say, and where it was recorded', () => {
    const recorded = warning(3, { instruction: undefined, address: Option.none() })

    expect(SharedEliBuildResponseMapper.toEditionWarningResponse(recorded)).toEqual({
      kind: 'amendment_unresolved',
      address: null,
      buildId,
      index: 3,
    })
  })
})
