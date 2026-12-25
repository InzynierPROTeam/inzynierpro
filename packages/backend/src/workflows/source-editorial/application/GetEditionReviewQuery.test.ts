import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { EditionReviewItems } from '~backend/modules/editorial-work/public.js'
import { EditionReviews } from '~backend/modules/sources/public.js'

import {
  actorId,
  buildId,
  editionReview,
  itemId,
  refusalOf,
  sourceEditorialStubs,
  toEditionId,
} from '../testing/SourceEditorialStubs.js'
import * as GetEditionReviewQuery from './GetEditionReviewQuery.js'

const query = GetEditionReviewQuery.execute({ actorId, itemId })

const stubs = (permitted = true) => {
  const { entries, layer } = sourceEditorialStubs({ permitted })
  const reads: Array<ReadonlyArray<string>> = []

  return {
    entries,
    reads,
    layer: Layer.mergeAll(
      layer,
      Layer.mock(EditionReviewItems)({
        links: () => Effect.succeed({ editionId: toEditionId, buildId }),
      }),
      Layer.mock(EditionReviews)({
        read: (editionId, id) =>
          Effect.sync(() => {
            reads.push([editionId, id])

            return editionReview
          }),
      }),
    ),
  }
}

describe('GetEditionReviewQuery', () => {
  it.effect('reads the review of the edition and build the item links', () => {
    const { reads, layer } = stubs()

    return Effect.gen(function* () {
      expect(yield* query).toBe(editionReview)
      expect(reads).toEqual([[toEditionId, buildId]])
    }).pipe(Effect.provide(layer))
  })

  it.effect('reads nothing without the permission', () => {
    const { reads, layer } = stubs(false)

    return Effect.gen(function* () {
      expect(yield* refusalOf(query)).toBe('StaffPermissionMissing')
      expect(reads).toEqual([])
    }).pipe(Effect.provide(layer))
  })
})
