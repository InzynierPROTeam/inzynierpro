import { describe, expect, it } from '@effect/vitest'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { Effect, Layer } from 'effect'
import { StaffPermissionMissing } from '~backend/modules/staff/public.js'

import * as Ports from '../../testing/WorkItemPorts.js'
import { WorkItemReader } from '../ports/WorkItemReader.js'
import * as ListWorkItemsQuery from './ListWorkItemsQuery.js'

const answer = Ports.pageOf()

const page = {}

describe('ListWorkItemsQuery', () => {
  it.effect('answers a member who handles work', () =>
    Effect.gen(function* () {
      expect(yield* ListWorkItemsQuery.execute({ actorId: Ports.editor, filter: page })).toEqual(
        answer,
      )
    }).pipe(
      Effect.provide(
        Layer.merge(
          Ports.staffAccess,
          Layer.mock(WorkItemReader)({
            list: userId => (userId === Ports.editor ? Effect.succeed(answer) : Effect.die(userId)),
          }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ListWorkItemsQuery.execute({ actorId: Ports.outsider, filter: page }),
      )

      expect(failure).toEqual(new StaffPermissionMissing({ permission: workItemsHandlePermission }))
    }).pipe(Effect.provide(Layer.merge(Ports.staffAccess, Layer.mock(WorkItemReader)({})))),
  )
})
