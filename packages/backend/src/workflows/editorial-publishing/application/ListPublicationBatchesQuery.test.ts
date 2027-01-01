import { expect, it } from '@effect/vitest'
import { PageNumber, PageLimit } from '@inzpro/domain/common/pagination'
import { Effect, Layer } from 'effect'

import { actorId, publishingStubs } from '../testing/PublishingStubs.js'
import * as ListPublicationBatchesQuery from './ListPublicationBatchesQuery.js'
import { PublicationBatchReader } from './ports/PublicationBatchReader.js'

it.effect('requires the publication grant before listing groups', () => {
  const { layer, entries } = publishingStubs()

  return Effect.gen(function* () {
    yield* ListPublicationBatchesQuery.execute({ actorId, page: {} })
    expect(entries).toEqual(['require content:publish', 'list'])
  }).pipe(
    Effect.provide(
      Layer.merge(
        layer,
        Layer.mock(PublicationBatchReader)({
          list: () =>
            Effect.sync(() => {
              entries.push('list')

              return {
                data: [],
                meta: { page: PageNumber.make(1), limit: PageLimit.make(20), total: 0, offset: 0 },
              }
            }),
        }),
      ),
    ),
  )
})
