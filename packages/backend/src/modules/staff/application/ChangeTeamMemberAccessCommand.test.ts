import { describe, expect, it } from '@effect/vitest'
import { teamManagePermission } from '@inzpro/domain/common/permission'
import { Effect } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { StaffPermissionMissing } from '../domain/StaffErrors.js'
import * as StaffPorts from '../testing/StaffPorts.js'
import * as ChangeTeamMemberAccessCommand from './ChangeTeamMemberAccessCommand.js'

describe('ChangeTeamMemberAccessCommand', () => {
  it.effect('records a change that leaves the access as it was', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* ChangeTeamMemberAccessCommand.execute({
        actorId: StaffPorts.manager,
        userId: StaffPorts.member,
        access: StaffPorts.memberAccess,
      })

      expect(journal.entries).toEqual([
        'begin',
        'lock',
        'activity change_team_member_access by account',
        'read member',
        'commit',
      ])
    }).pipe(Effect.provide(StaffPorts.staffServices(journal)))
  })

  it.effect('refuses an actor without team management', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ChangeTeamMemberAccessCommand.execute({
          actorId: StaffPorts.member,
          userId: StaffPorts.member,
          access: StaffPorts.managerAccess,
        }),
      )

      expect(failure).toEqual(new StaffPermissionMissing({ permission: teamManagePermission }))
      expect(journal.entries).toEqual(['begin', 'lock', 'rollback'])
    }).pipe(Effect.provide(StaffPorts.staffServices(journal)))
  })
})
