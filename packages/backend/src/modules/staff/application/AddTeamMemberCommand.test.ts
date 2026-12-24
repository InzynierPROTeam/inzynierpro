import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { AdminRoleMissing, TeamMemberPresent } from '../domain/StaffErrors.js'
import * as StaffPorts from '../testing/StaffPorts.js'
import * as AddTeamMemberCommand from './AddTeamMemberCommand.js'
import { StaffAccountNotFound } from './StaffApplicationErrors.js'

const input = {
  actorId: StaffPorts.manager,
  email: StaffPorts.emailOf('learner'),
  access: StaffPorts.memberAccess,
}

describe('AddTeamMemberCommand', () => {
  it.effect('adds the account of the address in one transaction', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      expect(yield* AddTeamMemberCommand.execute(input)).toEqual(
        StaffPorts.teamMember(StaffPorts.learner),
      )
      expect(journal.entries).toEqual([
        'begin',
        'lock',
        'role learner staff',
        'added staff by account',
        'grant learner content:edit',
        'added content:edit by account',
        'activity add_team_member by account',
        'read learner',
        'commit',
      ])
    }).pipe(Effect.provide(StaffPorts.staffServices(journal)))
  })

  it.effect.each([
    {
      situation: 'an address no account uses',
      refused: { ...input, email: StaffPorts.emailOf('nobody') },
      refusal: new StaffAccountNotFound(),
    },
    {
      situation: 'a current member',
      refused: { ...input, email: StaffPorts.emailOf('member') },
      refusal: new TeamMemberPresent(),
    },
    {
      situation: 'a manager adding an admin',
      refused: { ...input, access: StaffPorts.adminAccess },
      refusal: new AdminRoleMissing(),
    },
  ])('writes nothing for $situation', ({ refused, refusal }) => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      expect(yield* Effect.flip(AddTeamMemberCommand.execute(refused))).toEqual(refusal)
      expect(journal.entries).toEqual(['begin', 'lock', 'rollback'])
    }).pipe(Effect.provide(StaffPorts.staffServices(journal)))
  })
})
