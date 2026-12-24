import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/public.js'
import { DailyPlans } from '~backend/modules/learning/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import { StudyMaterialReader } from './ports/StudyMaterialReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('OpenDailyPlanCommand.execute')(function* ({
  userId,
  pathId,
}: Input) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService
  const studyMaterialReader = yield* StudyMaterialReader
  const dailyPlans = yield* DailyPlans
  const preparationAccessService = yield* PreparationAccessService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)

      const { goal } = yield* preparationAccessService.require(userId, pathId, {
        part: writtenExamAccess,
      })

      const progress = yield* studyMaterialReader.learningRound(userId, pathId)

      return yield* dailyPlans.open({
        userId,
        pathId,
        part: writtenExamAccess,
        examAt: goal.writtenAt,
        now: yield* DateTime.now,
        progress,
      })
    }),
  )
})
