import { type UserAccess } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { accessAdded } from '@inzpro/domain/modules/staff/staff-access-change'
import { Context, Layer, DateTime, Effect, Option } from 'effect'

import { accessAuthor, accessChanges, isPermission } from '../domain/staff-access.rules.js'
import type { AccessActor } from '../domain/staff.model.js'
import type { StaffReadError, StaffWriteError } from './errors.js'
import { StaffReader } from './staff.reader.js'
import { StaffRepository } from './staff.repository.js'

export class StaffAccessService extends Context.Service<
  StaffAccessService,
  {
    readonly saveStaffAccess: (
      userId: UserId,
      access: UserAccess,
      actor: AccessActor,
    ) => Effect.Effect<void, StaffReadError | StaffWriteError>
  }
>()('api/modules/staff/StaffAccessService') {
  static readonly layer = Layer.effect(
    StaffAccessService,
    Effect.gen(function* () {
      const staffReader = yield* StaffReader
      const staffRepository = yield* StaffRepository

      const saveStaffAccess = Effect.fn('StaffAccessService.saveStaffAccess')(function* (
        userId: UserId,
        access: UserAccess,
        actor: AccessActor,
      ) {
        const changes = accessChanges(yield* staffReader.accessOf(userId), access)

        if (changes.length === 0) {
          return
        }

        const author = accessAuthor(actor)
        const changedAt = yield* DateTime.now

        yield* staffRepository.changeRole(userId, access.role)

        for (const { item, change } of changes) {
          if (isPermission(item)) {
            const grant = { userId, permission: item }

            yield* change === accessAdded
              ? staffRepository.addPermission(grant, changedAt)
              : staffRepository.deletePermission(grant)
          }

          yield* staffRepository.addAccessChange({
            ...author,
            targetUserId: Option.some(userId),
            item,
            change,
            changedAt,
          })
        }
      })

      return StaffAccessService.of({ saveStaffAccess })
    }),
  )
}
