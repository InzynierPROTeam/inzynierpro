import { describe, expect, it } from '@effect/vitest'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { Effect, Layer } from 'effect'
import { StaffPermissionMissing } from '~backend/modules/staff/public.js'

import * as Ports from '../../testing/WorkItemPorts.js'
import { WorkItemReader } from '../ports/WorkItemReader.js'
import * as ListWorkAssigneesQuery from './ListWorkAssigneesQuery.js'

const answer = Ports.pageOf()

const page = {}

describe('ListWorkAssigneesQuery', () => {
  it.effect('answers a member who handles work', () =>
    Effect.gen(function* () {
      expect(
        yield* ListWorkAssigneesQuery.execute({ actorId: Ports.editor, filter: page }),
      ).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Ports.staffAccess,
          Layer.mock(WorkItemReader)({ assignees: () => Effect.succeed(answer) }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ListWorkAssigneesQuery.execute({ actorId: Ports.outsider, filter: page }),
      )

      expect(failure).toEqual(new StaffPermissionMissing({ permission: workItemsHandlePermission }))
    }).pipe(Effect.provide(Layer.merge(Ports.staffAccess, Layer.mock(WorkItemReader)({})))),
  )
})
