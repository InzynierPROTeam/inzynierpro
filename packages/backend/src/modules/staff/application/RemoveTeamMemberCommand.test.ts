import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as StaffPorts from '../testing/StaffPorts.js'
import * as RemoveTeamMemberCommand from './RemoveTeamMemberCommand.js'

describe('RemoveTeamMemberCommand', () => {
  it.effect('takes the role and permissions away and records it', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* RemoveTeamMemberCommand.execute({
        actorId: StaffPorts.manager,
        userId: StaffPorts.member,
      })

      expect(journal.entries).toEqual([
        'begin',
        'lock',
        'role member user',
        'removed staff by account',
        'revoke member content:edit',
        'removed content:edit by account',
        'activity remove_team_member by account',
        'commit',
      ])
    }).pipe(Effect.provide(StaffPorts.staffServices(journal)))
  })
})
