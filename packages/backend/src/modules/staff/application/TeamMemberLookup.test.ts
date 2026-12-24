import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import { TeamMemberNotFound } from '../domain/StaffErrors.js'
import * as StaffPorts from '../testing/StaffPorts.js'
import { TeamReader } from './ports/TeamReader.js'
import * as TeamMemberLookup from './TeamMemberLookup.js'

const stored = {
  userId: StaffPorts.member,
  name: 'Jan Kowalski',
  email: StaffPorts.emailOf('member'),
  image: Option.none(),
  ...StaffPorts.memberAccess,
}

const reader = Layer.mock(TeamReader)({
  findMember: userId =>
    Effect.succeed(userId === stored.userId ? Option.some(stored) : Option.none()),
})

describe('TeamMemberLookup', () => {
  it.effect('finds a team member and refuses anyone else', () =>
    Effect.gen(function* () {
      expect(yield* TeamMemberLookup.requireTeamMember(StaffPorts.member)).toEqual(stored)
      expect(yield* Effect.flip(TeamMemberLookup.requireTeamMember(StaffPorts.learner))).toEqual(
        new TeamMemberNotFound(),
      )
    }).pipe(Effect.provide(reader)),
  )
})
