import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { OralDailyPlanService } from '~backend/modules/oral-study/application/OralDailyPlanService.js'
import { oralExamAt } from '~backend/modules/oral-study/domain/OralExamDayRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

export const openOralDailyPlan = Effect.fn('Study.openOralDailyPlan')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      const oralDailyPlanService = yield* OralDailyPlanService

      yield* userLockService.lockUser(userId)
      const { goal } = yield* requirePathAccess(userId, pathId, { part: oralExamAccess })

      return yield* oralDailyPlanService.currentOralDailyPlan(
        userId,
        pathId,
        oralExamAt(goal),
        yield* DateTime.now,
      )
    }),
  )
})
