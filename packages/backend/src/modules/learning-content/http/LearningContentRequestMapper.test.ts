import { describe, expect, it } from '@effect/vitest'
import { Option } from 'effect'

import * as LearningContentRequestMapper from './LearningContentRequestMapper.js'

describe('the learning content request mapper', () => {
  it('reads a missing address and page of a draft reference as absent', () => {
    // SAFETY: only the address and the page are converted.
    const references = [{ position: 1, address: null, page: 4 }] as never

    expect(LearningContentRequestMapper.toDraftReferences(references)).toStrictEqual([
      { position: 1, address: Option.none(), page: Option.some(4) },
    ])
  })
})
