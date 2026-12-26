import type { UserId } from '@inzpro/domain/modules/identity/user'
import { bothExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { nextUserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { PathOutcome } from '../domain/LearnerPath.js'
import { AssignmentRepository } from './ports/AssignmentRepository.js'
import { PreparationAccess } from './PreparationAccess.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('Preparation.ExtendPathCommand.execute')(function* ({
  userId,
  pathId,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const preparationAccess = yield* PreparationAccess
  const assignmentRepository = yield* AssignmentRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)

      const path = yield* preparationAccess.require(userId, pathId)

      if (path.accessScope !== bothExamAccess) {
        yield* assignmentRepository.setAccessScope(userId, pathId, bothExamAccess)
        yield* assignmentRepository.addGoal(userId, pathId, {
          version: nextUserExamGoalVersion(path.goal.version),
          examSessionId: path.goal.examSessionId,
          accessScopeAtChange: bothExamAccess,
          oralExamDate: path.goal.oralExamDate,
        })
      }

      return { qualificationPathId: pathId, existing: true, archived: false } satisfies PathOutcome
    }),
  )
})
