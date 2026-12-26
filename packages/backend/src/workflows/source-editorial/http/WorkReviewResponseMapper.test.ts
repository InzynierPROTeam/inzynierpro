import { describe, expect, it } from '@effect/vitest'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Option } from 'effect'

import { editionReview } from '../testing/SourceEditorialStubs.js'
import * as WorkReviewResponseMapper from './WorkReviewResponseMapper.js'

const address = DocumentSectionAddress.make('art:1')

describe('WorkReviewResponseMapper', () => {
  it('writes the unknown counts of an edition review as null', () => {
    expect(WorkReviewResponseMapper.toEditionReviewResponse(editionReview)).toEqual({
      ...editionReview,
      addedCount: null,
      changedCount: 1,
      removedCount: null,
    })
  })

  it('writes the missing side, unit, decision and verification of a check as null', () => {
    const check = {
      beforeLabel: 'Before',
      afterLabel: 'After',
      canResolve: false,
      verification: Option.none(),
      fragments: [
        {
          beforeAddress: Option.some(address),
          afterAddress: Option.none(),
          before: Option.none(),
          after: Option.none(),
          decision: Option.none(),
        },
      ],
    }

    expect(WorkReviewResponseMapper.toReferenceCheckResponse(check, new Map())).toEqual({
      beforeLabel: 'Before',
      afterLabel: 'After',
      canResolve: false,
      verification: null,
      fragments: [
        {
          beforeAddress: address,
          afterAddress: null,
          before: null,
          after: null,
          decision: null,
        },
      ],
    })
    expect(WorkReviewResponseMapper.referenceCheckContents(check)).toEqual([])
  })
})
