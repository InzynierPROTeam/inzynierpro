import { describe, expect, it } from '@effect/vitest'
import { teamManagePermission } from '@inzpro/domain/common/permission'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { StaffPermissionMissing } from '../domain/StaffErrors.js'
import * as StaffPorts from '../testing/StaffPorts.js'
import { emptyPage } from '../testing/TeamPages.js'
import * as ListTeamQuery from './ListTeamQuery.js'
import { TeamReader } from './ports/TeamReader.js'

const environment = Layer.merge(
  StaffPorts.staffServices(makeJournal()),
  Layer.mock(TeamReader)({ findMemberPage: () => Effect.succeed(emptyPage) }),
)

describe('ListTeamQuery', () => {
  it.effect('reads the team only for a team manager', () =>
    Effect.gen(function* () {
      expect(yield* ListTeamQuery.execute({ actorId: StaffPorts.manager, page: {} })).toEqual(
        emptyPage,
      )
      expect(
        yield* Effect.flip(ListTeamQuery.execute({ actorId: StaffPorts.member, page: {} })),
      ).toEqual(new StaffPermissionMissing({ permission: teamManagePermission }))
    }).pipe(Effect.provide(environment)),
  )
})
