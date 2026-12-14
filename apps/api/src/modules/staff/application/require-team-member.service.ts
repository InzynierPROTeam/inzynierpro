import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Layer, Effect, Option } from 'effect'

import { TeamMemberMissing } from '../domain/errors.js'
import type { TeamMember } from '../domain/staff.model.js'
import type { StaffReadError } from './errors.js'
import { TeamReader } from './team.reader.js'

export class TeamMemberService extends Context.Service<
  TeamMemberService,
  {
    readonly requireTeamMember: (
      userId: UserId,
    ) => Effect.Effect<TeamMember, StaffReadError | TeamMemberMissing>
  }
>()('api/modules/staff/TeamMemberService') {
  static readonly layer = Layer.effect(
    TeamMemberService,
    Effect.gen(function* () {
      const teamReader = yield* TeamReader

      const requireTeamMember = Effect.fn('TeamMemberService.requireTeamMember')(function* (
        userId: UserId,
      ) {
        const member = yield* teamReader.member(userId)

        if (Option.isNone(member)) {
          return yield* new TeamMemberMissing()
        }

        return member.value
      })

      return TeamMemberService.of({ requireTeamMember })
    }),
  )
}
