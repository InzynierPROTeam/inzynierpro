import type { UserId } from '@inzpro/domain/modules/identity/user'
import { type ExamPart, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { DailyPlans } from '~backend/modules/learning/public.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'

export const openDailyPlan = Effect.fn('Study.openDailyPlan')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const studyReader = yield* StudyReader
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      const dailyPlans = yield* DailyPlans

      yield* userLockService.lockUser(userId)
      const { goal } = yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })

      const part: ExamPart = writtenExamAccess

      const today = {
        userId,
        pathId,
        part,
        examAt: goal.writtenAt,
        now: yield* DateTime.now,
      }

      const progress = yield* studyReader.learningRound(userId, pathId)

      return yield* dailyPlans.open({ ...today, progress })
    }),
  )
})
