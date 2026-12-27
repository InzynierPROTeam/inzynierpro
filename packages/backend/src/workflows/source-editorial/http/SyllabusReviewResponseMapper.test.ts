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
            documentId: Option.some(plannedPath.addedDocumentIds[0]!),
            section: Option.none(),
            questionIds: [],
          },
        ],
      }),
    ).toMatchObject({
      interpretationVersion: 1,
      confirmedAt: null,
      itemCount: 1,
      advisories: [{ document: { id: plannedPath.addedDocumentIds[0] }, section: null }],
      paths: [
        {
          chamberName: 'IARP',
          documentCount: 1,
          addedDocuments: [{ id: plannedPath.addedDocumentIds[0] }],
          droppedDocuments: [],
        },
      ],
    })
  })
})
