import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { UserLockService } from '~api/modules/identity/application/user-lock.service.js'
import { OralDailyPlanService } from '~api/modules/oral-study/application/oral-daily-plan.service.js'
import { oralExamAt } from '~api/modules/oral-study/domain/oral-exam-day.rules.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'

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
