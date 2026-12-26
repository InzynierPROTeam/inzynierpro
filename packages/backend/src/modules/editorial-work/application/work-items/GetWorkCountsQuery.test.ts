import { describe, expect, it } from '@effect/vitest'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { WorkItemCount } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Layer } from 'effect'
import { StaffPermissionMissing } from '~backend/modules/staff/public.js'

import * as Ports from '../../testing/WorkItemPorts.js'
import { WorkItemReader } from '../ports/WorkItemReader.js'
import * as GetWorkCountsQuery from './GetWorkCountsQuery.js'

const answer = { mine: WorkItemCount.make(2), unassigned: WorkItemCount.make(3) }

describe('GetWorkCountsQuery', () => {
  it.effect('answers a member who handles work', () =>
    Effect.gen(function* () {
      expect(yield* GetWorkCountsQuery.execute(Ports.editor)).toEqual(answer)
    }).pipe(
      Effect.provide(
        Layer.merge(
          Ports.staffAccess,
          Layer.mock(WorkItemReader)({ counts: () => Effect.succeed(answer) }),
        ),
      ),
    ),
  )

  it.effect('refuses anyone else without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(GetWorkCountsQuery.execute(Ports.outsider))

      expect(failure).toEqual(new StaffPermissionMissing({ permission: workItemsHandlePermission }))
    }).pipe(Effect.provide(Layer.merge(Ports.staffAccess, Layer.mock(WorkItemReader)({})))),
  )
})
