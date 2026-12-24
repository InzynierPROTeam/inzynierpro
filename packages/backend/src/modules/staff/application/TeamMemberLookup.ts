import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Option } from 'effect'

import { TeamMemberNotFound } from '../domain/StaffErrors.js'
import { TeamReader } from './ports/TeamReader.js'

export const requireTeamMember = Effect.fn('TeamMemberLookup.requireTeamMember')(function* (
  userId: UserId,
) {
  const teamReader = yield* TeamReader
  const member = yield* teamReader.findMember(userId)

  if (Option.isNone(member)) {
    return yield* new TeamMemberNotFound()
  }

  return member.value
})
