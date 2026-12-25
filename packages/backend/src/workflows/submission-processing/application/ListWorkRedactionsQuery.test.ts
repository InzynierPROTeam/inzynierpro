import { describe, expect, it } from '@effect/vitest'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { Effect, Layer } from 'effect'
import {
  editor,
  outsider,
  pageOf,
  staffAccess,
} from '~backend/modules/editorial-work/testing/WorkItemPorts.js'
import { itemIdOf } from '~backend/modules/editorial-work/testing/WorkItemSamples.js'
import { SubmissionsForEditors } from '~backend/modules/submissions/public.js'

import * as ListWorkRedactionsQuery from './ListWorkRedactionsQuery.js'

const layer = Layer.mergeAll(
  staffAccess,
  Layer.mock(SubmissionsForEditors)({ redactions: () => Effect.succeed(pageOf()) }),
)

const list = (actorId = editor) =>
  ListWorkRedactionsQuery.execute({
    actorId,
    itemId: itemIdOf(1),
    page: { page: PageNumber.make(1), limit: PageLimit.make(10) },
  })

describe('ListWorkRedactionsQuery', () => {
  it.effect('lists the redactions only to someone who handles work', () =>
    Effect.gen(function* () {
      expect(yield* list()).toEqual(pageOf())
      expect(yield* Effect.flip(list(outsider))).toHaveProperty('_tag', 'StaffPermissionMissing')
    }).pipe(Effect.provide(layer)),
  )
})
