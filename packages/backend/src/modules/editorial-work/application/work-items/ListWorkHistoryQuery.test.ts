import { describe, expect, it } from '@effect/vitest'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { Effect, Layer } from 'effect'
import { StaffPermissionMissing } from '~backend/modules/staff/public.js'

import * as Ports from '../../testing/WorkItemPorts.js'
import { itemIdOf } from '../../testing/WorkItemSamples.js'
import { WorkItemReader } from '../ports/WorkItemReader.js'
import * as ListWorkHistoryQuery from './ListWorkHistoryQuery.js'

const answer = Ports.pageOf()

const page = {}

describe('ListWorkHistoryQuery', () => {
  it.effect('answers a member who handles work', () =>
    Effect.gen(function* () {
      expect(
        yield* ListWorkHistoryQuery.execute({ actorId: Ports.editor, itemId: itemIdOf(1), page }),
      ).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Ports.staffAccess,
          Layer.mock(WorkItemReader)({
            history: id => (id === itemIdOf(1) ? Effect.succeed(answer) : Effect.die(id)),
          }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ListWorkHistoryQuery.execute({ actorId: Ports.outsider, itemId: itemIdOf(1), page }),
      )

      expect(failure).toEqual(new StaffPermissionMissing({ permission: workItemsHandlePermission }))
    }).pipe(Effect.provide(Layer.merge(Ports.staffAccess, Layer.mock(WorkItemReader)({})))),
  )
})
