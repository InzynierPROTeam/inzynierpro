import { describe, expect, it } from '@effect/vitest'
import { Option } from 'effect'

import { plannedPath, reviewSample } from '../testing/SyllabusReviewSamples.js'
import * as SyllabusReviewResponseMapper from './SyllabusReviewResponseMapper.js'

describe('SyllabusReviewResponseMapper', () => {
  it('counts documents and turns absent values into nulls', () => {
    expect(
      SyllabusReviewResponseMapper.toSyllabusReviewResponse({
        review: reviewSample,
        advisories: [
          {
            advisory: 'documentWithoutQuestions',
            pathId: plannedPath.pathId,
            documentId: Option.none(),
            section: Option.none(),
            questionIds: [],
          },
        ],
      }),
    ).toMatchObject({
      interpretationVersion: 1,
      confirmedAt: null,
      itemCount: 1,
      advisories: [{ documentId: null, section: null }],
      paths: [{ documentCount: 1, addedDocumentIds: plannedPath.addedDocumentIds }],
    })
  })
})
