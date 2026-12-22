import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Layer, Effect, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { TeamMemberMissing } from '../domain/Errors.js'
import type { TeamMember } from '../domain/StaffModel.js'
import { TeamReader } from './TeamReader.js'

export class TeamMemberService extends Context.Service<
  TeamMemberService,
  {
    readonly requireTeamMember: (
      userId: UserId,
    ) => Effect.Effect<TeamMember, InfrastructureError | TeamMemberMissing>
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
