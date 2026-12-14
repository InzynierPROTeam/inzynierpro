import { type UserAccess } from '@inzpro/domain/common/permission'
import { isTeamRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Layer, Effect } from 'effect'

import { type AdminRoleMissing, LastAdmin, TeamMemberMissing } from '../domain/errors.js'
import { endsAdministration, touchesAdmin } from '../domain/staff-access.rules.js'
import { AccessActor } from '../domain/staff.model.js'
import type { StaffReadError, StaffWriteError } from './errors.js'
import { StaffAccessService } from './save-staff-access.service.js'
import { checkAdmin } from './staff-access.policy.js'
import { StaffReader } from './staff.reader.js'

export class TeamAccessService extends Context.Service<
  TeamAccessService,
  {
    readonly replaceTeamMemberAccess: (
      actorId: UserId,
      userId: UserId,
      access: UserAccess,
    ) => Effect.Effect<
      void,
      StaffReadError | StaffWriteError | TeamMemberMissing | LastAdmin | AdminRoleMissing
    >
  }
>()('api/modules/staff/TeamAccessService') {
  static readonly layer = Layer.effect(
    TeamAccessService,
    Effect.gen(function* () {
      const staffAccessService = yield* StaffAccessService
      const staffReader = yield* StaffReader

      const replaceTeamMemberAccess = Effect.fn('TeamAccessService.replaceTeamMemberAccess')(
        function* (actorId: UserId, userId: UserId, access: UserAccess) {
          const current = yield* staffReader.accessOf(userId)

          if (!isTeamRole(current.role)) {
            return yield* new TeamMemberMissing()
          }

          if (touchesAdmin(current, access)) {
            yield* checkAdmin(staffReader, actorId)
          }

          if (endsAdministration(current, access) && !(yield* staffReader.hasOtherAdmin(userId))) {
            return yield* new LastAdmin()
          }

          yield* staffAccessService.saveStaffAccess(
            userId,
            access,
            AccessActor.Account({ userId: actorId }),
          )
        },
      )

      return TeamAccessService.of({ replaceTeamMemberAccess })
    }),
  )
}
