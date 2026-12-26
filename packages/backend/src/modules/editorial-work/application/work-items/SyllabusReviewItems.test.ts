import { describe, expect, it } from '@effect/vitest'
import { SyllabusEditionId } from '@inzpro/domain/modules/learning-content/syllabus'
import { Effect, Layer, Option } from 'effect'

import { idOf, itemIdOf } from '../../testing/WorkItemSamples.js'
import { WorkItemNotFound } from '../EditorialWorkApplicationErrors.js'
import { WorkItemReader } from '../ports/WorkItemReader.js'
import { SyllabusReviewItems } from './SyllabusReviewItems.js'

const editionId = SyllabusEditionId.make(idOf(32))

const editionOf = (found: Option.Option<typeof editionId>) =>
  SyllabusReviewItems.use(items => items.editionOf(itemIdOf(1))).pipe(
    Effect.provide(
      SyllabusReviewItems.layer.pipe(
        Layer.provide(Layer.mock(WorkItemReader)({ syllabusReview: () => Effect.succeed(found) })),
      ),
    ),
  )

describe('SyllabusReviewItems', () => {
  it.effect('names the list edition a review is about, if the work is such a review', () =>
    Effect.gen(function* () {
      expect(yield* editionOf(Option.some(editionId))).toBe(editionId)
      expect(yield* Effect.flip(editionOf(Option.none()))).toEqual(new WorkItemNotFound())
    }),
  )
})
