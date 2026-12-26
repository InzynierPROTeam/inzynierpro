import { describe, expect, it } from '@effect/vitest'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { Effect, Layer } from 'effect'
import { EditionReviewItems } from '~backend/modules/editorial-work/public.js'
import { EditionReviews } from '~backend/modules/sources/public.js'

import {
  actorId,
  buildId,
  itemId,
  refusalOf,
  sourceEditorialStubs,
  toEditionId,
} from '../testing/SourceEditorialStubs.js'
import * as ListEditionReviewChangesQuery from './ListEditionReviewChangesQuery.js'

const page = { limit: PageLimit.make(5) }
const query = ListEditionReviewChangesQuery.execute({ actorId, itemId, page })

const changes = {
  data: [],
  meta: { total: 0, page: PageNumber.make(1), limit: PageLimit.make(5), offset: 0 },
}

const stubs = (permitted = true) => {
  const { layer } = sourceEditorialStubs({ permitted })
  const reads: Array<unknown> = []

  return {
    reads,
    layer: Layer.mergeAll(
      layer,
      Layer.mock(EditionReviewItems)({
        links: () => Effect.succeed({ editionId: toEditionId, buildId }),
      }),
      Layer.mock(EditionReviews)({
        listChanges: (editionId, id, asked) =>
          Effect.sync(() => {
            reads.push([editionId, id, asked])

            return changes
          }),
      }),
    ),
  }
}

describe('ListEditionReviewChangesQuery', () => {
  it.effect('lists the asked page of changes of the linked edition', () => {
    const { reads, layer } = stubs()

    return Effect.gen(function* () {
      expect(yield* query).toBe(changes)
      expect(reads).toEqual([[toEditionId, buildId, page]])
    }).pipe(Effect.provide(layer))
  })

  it.effect('lists nothing without the permission', () => {
    const { reads, layer } = stubs(false)

    return Effect.gen(function* () {
      expect(yield* refusalOf(query)).toBe('StaffPermissionMissing')
      expect(reads).toEqual([])
    }).pipe(Effect.provide(layer))
  })
})
