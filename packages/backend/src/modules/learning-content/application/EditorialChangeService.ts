import { sourcesManagePermission, type Permission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'
import type { StaffReadError, StaffWriteError } from '~api/modules/staff/application/errors.js'
import { checkPermission } from '~api/modules/staff/application/staff-access.policy.js'
import { StaffAccountService } from '~api/modules/staff/application/staff-account.service.js'
import { StaffActivityService } from '~api/modules/staff/application/staff-activity.service.js'
import { StaffReader } from '~api/modules/staff/application/staff.reader.js'
import type { StaffPermissionMissing } from '~api/modules/staff/domain/errors.js'
import type { QuestionActivity, SourceActivity } from '~api/modules/staff/domain/staff.model.js'

type EditorialChangeError = StaffReadError | StaffWriteError | StaffPermissionMissing

export class EditorialChangeService extends Context.Service<
  EditorialChangeService,
  {
    readonly changeContent: <A, E, R>(
      userId: UserId,
      permission: Permission,
      activity: QuestionActivity['operation'],
      resourceId: (result: A) => QuestionActivity['resourceId'],
      operation: Effect.Effect<A, E, R>,
    ) => Effect.Effect<A, E | EditorialChangeError, R>
    readonly changeSource: <A, E, R>(
      userId: UserId,
      activity: (result: A) => SourceActivity,
      operation: Effect.Effect<A, E, R>,
    ) => Effect.Effect<A, E | EditorialChangeError, R>
  }
>()('api/modules/learning-content/EditorialChangeService') {
  static readonly layer = Layer.effect(
    EditorialChangeService,
    Effect.gen(function* () {
      const staffReader = yield* StaffReader
      const staffAccountService = yield* StaffAccountService
      const staffActivityService = yield* StaffActivityService

      const applyChange = Effect.fn('EditorialChangeService.applyChange')(function* <A, E, R>(
        userId: UserId,
        permission: Permission,
        activity: (result: A) => SourceActivity | QuestionActivity,
        operation: Effect.Effect<A, E, R>,
      ) {
        yield* staffAccountService.lockManagement
        yield* checkPermission(staffReader, userId, permission)

        const result = yield* operation
        yield* staffActivityService.record({ ...activity(result), actorId: userId })

        return result
      })

      return EditorialChangeService.of({
        changeContent: Effect.fn('EditorialChangeService.changeContent')(
          (userId, permission, activity, resourceId, operation) =>
            applyChange(
              userId,
              permission,
              result => ({ operation: activity, resourceId: resourceId(result) }),
              operation,
            ),
        ),
        changeSource: Effect.fn('EditorialChangeService.changeSource')(
          (userId, activity, operation) =>
            applyChange(userId, sourcesManagePermission, activity, operation),
        ),
      })
    }),
  )
}
