import { describe, expect, it } from '@effect/vitest'
import { teamManagePermission } from '@inzpro/domain/common/permission'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { StaffPermissionMissing, TeamMemberNotFound } from '../domain/StaffErrors.js'
import * as StaffPorts from '../testing/StaffPorts.js'
import * as GetTeamMemberQuery from './GetTeamMemberQuery.js'
import { TeamReader } from './ports/TeamReader.js'

const environment = Layer.merge(
  StaffPorts.staffServices(makeJournal()),
  Layer.mock(TeamReader)({ findMember: () => Effect.succeedNone }),
)

describe('GetTeamMemberQuery', () => {
  it.effect('checks the actor before saying whether the member exists', () =>
    Effect.gen(function* () {
      const userId = StaffPorts.learner

      expect(
        yield* Effect.flip(GetTeamMemberQuery.execute({ actorId: StaffPorts.manager, userId })),
      ).toEqual(new TeamMemberNotFound())
      expect(
        yield* Effect.flip(GetTeamMemberQuery.execute({ actorId: StaffPorts.member, userId })),
      ).toEqual(new StaffPermissionMissing({ permission: teamManagePermission }))
    }).pipe(Effect.provide(environment)),
  )
})
