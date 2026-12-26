import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { SyllabusReviewItems } from '~backend/modules/editorial-work/public.js'
import { SyllabusReviews } from '~backend/modules/sources/public.js'
import { syllabusEditionId } from '~backend/modules/sources/testing/SyllabusSamples.js'

import {
  actorId,
  itemId,
  refusalOf,
  sourceEditorialStubs,
} from '../testing/SourceEditorialStubs.js'
import { reviewSample } from '../testing/SyllabusReviewSamples.js'
import * as GetSyllabusReviewQuery from './GetSyllabusReviewQuery.js'
import { SyllabusImpactReader } from './ports/SyllabusImpactReader.js'

const query = GetSyllabusReviewQuery.execute({ actorId, itemId })

const stubs = (permitted = true) => {
  const { entries, layer } = sourceEditorialStubs({ permitted })

  return {
    entries,
    layer: Layer.mergeAll(
      layer,
      Layer.mock(SyllabusReviewItems)({ editionOf: () => Effect.succeed(syllabusEditionId) }),
      Layer.mock(SyllabusReviews)({ review: () => Effect.succeed(reviewSample) }),
      Layer.mock(SyllabusImpactReader)({
        questions: () => Effect.succeed([]),
        blueprintSections: () => Effect.succeed([]),
      }),
    ),
  }
}

describe('GetSyllabusReviewQuery', () => {
  it.effect('adds the advisories of each path to the review', () => {
    const { entries, layer } = stubs()

    return Effect.gen(function* () {
      expect(yield* query).toMatchObject({
        review: reviewSample,
        advisories: [{ advisory: 'documentWithoutQuestions' }],
      })
      expect(entries).toEqual(['require work_items:handle'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('shows nothing without the permission', () =>
    Effect.gen(function* () {
      expect(yield* refusalOf(query)).toBe('StaffPermissionMissing')
    }).pipe(Effect.provide(stubs(false).layer)),
  )
})
