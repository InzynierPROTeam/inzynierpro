import type { UserId } from '@inzpro/domain/modules/identity/user'
import { bothExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { nextUserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'

import { requirePathAccess } from './PathAccessPolicy.js'
import { PreparationRepository } from './PreparationRepository.js'

export const extendPath = Effect.fn('Preparation.extendPath')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const preparationRepository = yield* PreparationRepository
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)
      const path = yield* requirePathAccess(userId, pathId)

      if (path.accessScope !== bothExamAccess) {
        yield* preparationRepository.extend(userId, pathId, bothExamAccess)
        yield* preparationRepository.appendGoal(
          userId,
          pathId,
          nextUserExamGoalVersion(path.goal.version),
          path.goal.examSessionId,
          bothExamAccess,
          path.goal.oralExamDate,
        )
      }

      return { qualificationPathId: pathId, existing: true, archived: false }
    }),
  )
})
