import { type Permission } from '@inzpro/domain/common/permission'
import { type UserId } from '@inzpro/domain/modules/identity/user'
import { type OralKnowledgeCheckId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { type OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { type WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { type questionOperations } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'
import { StaffAccountService } from '~api/modules/staff/application/staff-account.service.js'
import { StaffActivityService } from '~api/modules/staff/application/staff-activity.service.js'

export const changeContent = <A, E, R>(
  userId: UserId,
  permission: Permission,
  activity: (typeof questionOperations)[number],
  resourceId: (result: A) => WrittenQuestionId | OralQuestionId | OralKnowledgeCheckId,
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
          actorId: userId,
          operation: activity,
          resourceId: resourceId(result),
        })

        return result
      }),
    ),
  )
