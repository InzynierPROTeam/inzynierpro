import { describe, expect, it } from '@effect/vitest'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Layer, Option } from 'effect'

import { idOf, itemIdOf } from '../../testing/WorkItemSamples.js'
import { WorkItemNotFound } from '../EditorialWorkApplicationErrors.js'
import { WorkItemReader } from '../ports/WorkItemReader.js'
import { EditionReviewItems } from './EditionReviewItems.js'

const links = {
  editionId: DocumentEditionId.make(idOf(30)),
  buildId: EliBuildId.make(idOf(31)),
}

const reviewing = EditionReviewItems.layer.pipe(
  Layer.provide(
    Layer.mock(WorkItemReader)({
      editionReview: id => Effect.succeed(id === itemIdOf(1) ? Option.some(links) : Option.none()),
    }),
  ),
)

describe('EditionReviewItems', () => {
  it.effect('links a review to its edition and build, and names any other item missing', () =>
    Effect.gen(function* () {
      const editionReviewItems = yield* EditionReviewItems

      expect(yield* editionReviewItems.links(itemIdOf(1))).toEqual(links)
      expect(yield* Effect.flip(editionReviewItems.links(itemIdOf(2)))).toEqual(
        new WorkItemNotFound(),
      )
    }).pipe(Effect.provide(reviewing)),
  )
})
