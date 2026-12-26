import type { Permission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, DateTime, Effect, Layer } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { activityRecord, type StaffActivity, type StaffChange } from '../domain/StaffActivity.js'
import type { StaffPermissionMissing } from '../domain/StaffErrors.js'
import { StaffRepository } from './ports/StaffRepository.js'
import { StaffAccess } from './StaffAccess.js'

export class StaffChanges extends Context.Service<
  StaffChanges,
  {
    readonly lockAccess: Effect.Effect<void, InfrastructureError>
    readonly record: (activity: StaffActivity) => Effect.Effect<void, InfrastructureError>
    readonly perform: <A, E, R>(
      actorId: UserId,
      permission: Permission,
      operation: Effect.Effect<A, E, R>,
      changeOf: (result: A) => StaffChange,
    ) => Effect.Effect<A, E | InfrastructureError | StaffPermissionMissing, R>
  }
>()('backend/staff/StaffChanges') {
  static readonly layer = Layer.effect(
    StaffChanges,
    Effect.gen(function* () {
      const staffRepository = yield* StaffRepository
      const staffAccess = yield* StaffAccess

      const lockAccess = staffRepository.lockAccess.pipe(
        Effect.withSpan('Staff.StaffChanges.lockAccess'),
      )

      const record = Effect.fn('Staff.StaffChanges.record')(function* (activity: StaffActivity) {
        yield* staffRepository.addActivity(activityRecord(activity, yield* DateTime.now))
      })

      return StaffChanges.of({
        lockAccess,
        record,
        perform: Effect.fn('Staff.StaffChanges.perform')(function* <A, E, R>(
          actorId: UserId,
          permission: Permission,
          operation: Effect.Effect<A, E, R>,
          changeOf: (result: A) => StaffChange,
        ) {
          yield* lockAccess
          yield* staffAccess.require(actorId, permission)

          const result = yield* operation

          yield* record({ ...changeOf(result), actorId })

          return result
        }),
      })
    }),
  )
}
