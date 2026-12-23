import { sourcesManagePermission, type Permission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, Effect, Layer } from 'effect'
import {
  type QuestionActivity,
  type SourceActivity,
  StaffChanges,
  type StaffPermissionMissing,
} from '~backend/modules/staff/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

type EditorialChangeError = InfrastructureError | StaffPermissionMissing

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
      const staffChanges = yield* StaffChanges

      return EditorialChangeService.of({
        changeContent: Effect.fn('EditorialChangeService.changeContent')(
          (userId, permission, activity, resourceId, operation) =>
            staffChanges.perform(userId, permission, operation, result => ({
              operation: activity,
              resourceId: resourceId(result),
            })),
        ),
        changeSource: Effect.fn('EditorialChangeService.changeSource')(
          (userId, activity, operation) =>
            staffChanges.perform(userId, sourcesManagePermission, operation, activity),
        ),
      })
    }),
  )
}
