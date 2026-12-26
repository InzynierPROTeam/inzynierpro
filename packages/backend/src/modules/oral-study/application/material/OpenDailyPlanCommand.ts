import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { DailyPlans } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as OralExamDayPolicy from '../../domain/OralExamDayPolicy.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('OralStudy.OpenDailyPlanCommand.execute')(function* ({
  userId,
  pathId,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const studyMaterialReader = yield* StudyMaterialReader
  const dailyPlans = yield* DailyPlans
  const preparationAccess = yield* PreparationAccess

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)

      const { goal } = yield* preparationAccess.require(userId, pathId, {
        part: oralExamAccess,
      })

      const progress = yield* studyMaterialReader.learningRound(userId, pathId)

      return yield* dailyPlans.open({
        userId,
        pathId,
        part: oralExamAccess,
        examAt: OralExamDayPolicy.oralExamAt(goal),
        now: yield* DateTime.now,
        progress,
      })
    }),
  )
})
