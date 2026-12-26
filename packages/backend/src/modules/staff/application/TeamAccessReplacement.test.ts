import { describe, expect, it } from '@effect/vitest'
import { noTeamAccess } from '@inzpro/domain/common/permission'
import { Effect } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { LastAdmin, TeamMemberNotFound } from '../domain/StaffErrors.js'
import * as StaffPorts from '../testing/StaffPorts.js'
import * as TeamAccessReplacement from './TeamAccessReplacement.js'

describe('TeamAccessReplacement', () => {
  it.effect('saves the new access of a member as the actor', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* TeamAccessReplacement.replace({
        actorId: StaffPorts.manager,
        userId: StaffPorts.member,
        access: noTeamAccess,
      })

      expect(journal.entries).toEqual([
        'role member user',
        'removed staff by account',
        'revoke member content:edit',
        'removed content:edit by account',
      ])
    }).pipe(Effect.provide(StaffPorts.staffServices(journal)))
  })

  it.effect.each([
    {
      situation: 'someone outside the team',
      userId: StaffPorts.learner,
      refusal: new TeamMemberNotFound(),
    },
    { situation: 'the last admin', userId: StaffPorts.admin, refusal: new LastAdmin() },
  ])('writes nothing about $situation', ({ userId, refusal }) => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(
        TeamAccessReplacement.replace({
          actorId: StaffPorts.admin,
          userId,
          access: noTeamAccess,
        }),
      )

      expect(failure).toEqual(refusal)
      expect(journal.entries).toEqual([])
    }).pipe(Effect.provide(StaffPorts.staffServices(journal, { hasOtherAdmin: false })))
  })
})
