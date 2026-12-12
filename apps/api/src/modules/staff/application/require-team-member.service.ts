import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Option } from 'effect'

import { TeamMemberMissing } from '../domain/errors.js'
import { TeamReader } from './team.reader.js'

export const requireTeamMember = Effect.fn('Staff.requireTeamMember')(function* (userId: UserId) {
  const teamReader = yield* TeamReader
  const member = yield* teamReader.member(userId)

  if (Option.isNone(member)) {
    return yield* new TeamMemberMissing()
  }

  return member.value
})
