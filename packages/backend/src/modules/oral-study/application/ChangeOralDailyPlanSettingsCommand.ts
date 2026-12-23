import type { UserId } from '@inzpro/domain/modules/identity/user'
import { type ExamPart, oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { type DailyPlanSettingsChange, DailyPlans } from '~backend/modules/learning/public.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { oralExamAt } from '~backend/modules/oral-study/domain/OralExamDayRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

export const changeOralDailyPlanSettings = Effect.fn('Study.changeOralDailyPlanSettings')(
  function* (userId: UserId, pathId: QualificationPathId, change: DailyPlanSettingsChange) {
    const oralStudyReader = yield* OralStudyReader
    const transaction = yield* Transaction
    const userLockService = yield* UserLockService

    return yield* transaction.run(
      Effect.gen(function* () {
        const dailyPlans = yield* DailyPlans

        yield* userLockService.lockUser(userId)
        const { goal } = yield* requirePathAccess(userId, pathId, { part: oralExamAccess })

        const part: ExamPart = oralExamAccess

        const today = {
          userId,
          pathId,
          part,
          examAt: oralExamAt(goal),
          now: yield* DateTime.now,
        }

        yield* dailyPlans.changeSettings({ ...today, change })

        const progress = yield* oralStudyReader.learningRound(userId, pathId)

        return yield* dailyPlans.open({ ...today, progress })
      }),
    )
  },
)
