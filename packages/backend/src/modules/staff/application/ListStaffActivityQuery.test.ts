import { describe, expect, it } from '@effect/vitest'
import { teamManagePermission } from '@inzpro/domain/common/permission'
import { StaffActivityId } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { StaffPermissionMissing } from '../domain/StaffErrors.js'
import * as StaffPorts from '../testing/StaffPorts.js'
import { emptyPage } from '../testing/TeamPages.js'
import * as ListStaffActivityQuery from './ListStaffActivityQuery.js'
import { TeamReader } from './ports/TeamReader.js'

const activity = {
  id: StaffActivityId.make('0190a000-0000-7000-8000-000000000009'),
  operation: 'bootstrap_staff' as const,
  targetId: Option.none(),
  occurredAt: DateTime.makeUnsafe('2026-11-13T08:00:00.000Z'),
}

const environment = Layer.merge(
  StaffPorts.staffServices(makeJournal()),
  Layer.mock(TeamReader)({
    findActivityPage: () =>
      Effect.succeed({
        ...emptyPage,
        data: [{ ...activity, actorKind: 'bootstrap' as const, actorAccount: Option.none() }],
      }),
  }),
)

const page = { actorId: Option.none() }

describe('ListStaffActivityQuery', () => {
  it.effect('shows the activity only to a team manager', () =>
    Effect.gen(function* () {
      const listed = yield* ListStaffActivityQuery.execute({ actorId: StaffPorts.manager, page })

      expect(listed.data).toEqual([{ ...activity, actor: { kind: 'bootstrap' } }])
      expect(
        yield* Effect.flip(ListStaffActivityQuery.execute({ actorId: StaffPorts.member, page })),
      ).toEqual(new StaffPermissionMissing({ permission: teamManagePermission }))
    }).pipe(Effect.provide(environment)),
  )
})
