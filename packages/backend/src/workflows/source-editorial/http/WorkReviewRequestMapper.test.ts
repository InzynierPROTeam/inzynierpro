import { describe, expect, it } from '@effect/vitest'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Option } from 'effect'

import * as WorkReviewRequestMapper from './WorkReviewRequestMapper.js'

const address = DocumentSectionAddress.make('art:1')

describe('WorkReviewRequestMapper', () => {
  it('reads an absent side of a decided unit', () => {
    expect(
      WorkReviewRequestMapper.toFragmentVersionPair({ beforeAddress: address, afterAddress: null }),
    ).toEqual({ beforeAddress: Option.some(address), afterAddress: Option.none() })
  })
})
