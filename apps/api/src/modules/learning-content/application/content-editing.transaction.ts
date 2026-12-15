import { sourcesManagePermission, type Permission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'
import { StaffAccountService } from '~api/modules/staff/application/staff-account.service.js'
import { StaffActivityService } from '~api/modules/staff/application/staff-activity.service.js'
import type { QuestionActivity, SourceActivity } from '~api/modules/staff/domain/staff.model.js'

const runContentChange = <A, E, R>(
  userId: UserId,
  permission: Permission,
  activity: (result: A) => SourceActivity | QuestionActivity,
  operation: Effect.Effect<A, E, R>,
) =>
  Transaction.use(transaction =>
    transaction.run(
      Effect.gen(function* () {
        const staffAccountService = yield* StaffAccountService
        const staffActivityService = yield* StaffActivityService

        yield* staffAccountService.lockManagement
        yield* requirePermission(userId, permission)

        const result = yield* operation
        yield* staffActivityService.record({
          ...activity(result),
          actorId: userId,
        })

        return result
      }),
    ),
  )

export const changeContent = <A, E, R>(
  userId: UserId,
  permission: Permission,
  activity: QuestionActivity['operation'],
  resourceId: (result: A) => QuestionActivity['resourceId'],
  operation: Effect.Effect<A, E, R>,
) =>
  runContentChange(
    userId,
    permission,
    result => ({ operation: activity, resourceId: resourceId(result) }),
    operation,
  )

export const changeSource = <A, E, R>(
  userId: UserId,
  activity: (result: A) => SourceActivity,
  operation: Effect.Effect<A, E, R>,
) => runContentChange(userId, sourcesManagePermission, activity, operation)
