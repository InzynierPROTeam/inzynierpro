import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { WrittenDailyPlanService } from '~backend/modules/written-study/application/DailyPlanService.js'

export const openDailyPlan = Effect.fn('Study.openDailyPlan')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      const writtenDailyPlanService = yield* WrittenDailyPlanService

      yield* userLockService.lockUser(userId)
      const { goal } = yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })

      return yield* writtenDailyPlanService.currentDailyPlan(
        userId,
        pathId,
        goal.writtenAt,
        yield* DateTime.now,
      )
    }),
  )
})
