import { noTeamAccess, type Permission, type UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import * as StaffAccessPolicy from '../domain/StaffAccessPolicy.js'
import type { StaffPermissionMissing } from '../domain/StaffErrors.js'
import { StaffAccessReader } from './ports/StaffAccessReader.js'

export class StaffAccess extends Context.Service<
  StaffAccess,
  {
    readonly accessOf: (userId: UserId) => Effect.Effect<UserAccess, InfrastructureError>
    readonly require: (
      userId: UserId,
      permission: Permission,
    ) => Effect.Effect<void, InfrastructureError | StaffPermissionMissing>
    readonly requireContentAccess: (
      userId: UserId,
    ) => Effect.Effect<void, InfrastructureError | StaffPermissionMissing>
  }
>()('backend/staff/StaffAccess') {
  static readonly layer = Layer.effect(
    StaffAccess,
    Effect.gen(function* () {
      const staffAccessReader = yield* StaffAccessReader

      const accessOf = Effect.fn('Staff.StaffAccess.accessOf')(function* (userId: UserId) {
        return Option.getOrElse(yield* staffAccessReader.findAccess(userId), () => noTeamAccess)
      })

      return StaffAccess.of({
        accessOf,
        require: Effect.fn('Staff.StaffAccess.require')(function* (userId, permission) {
          yield* StaffAccessPolicy.requirePermission(yield* accessOf(userId), permission)
        }),
        requireContentAccess: Effect.fn('Staff.StaffAccess.requireContentAccess')(
          function* (userId) {
            yield* StaffAccessPolicy.requireContentAccess(yield* accessOf(userId))
          },
        ),
      })
    }),
  )
}
