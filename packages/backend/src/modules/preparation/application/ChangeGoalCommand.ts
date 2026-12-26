import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { ExamSelection, QualificationPaths } from '~backend/modules/qualifications/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as GoalChangePolicy from '../domain/GoalChangePolicy.js'
import type { GoalChange } from '../domain/GoalChangePolicy.js'
import type { PathOutcome } from '../domain/LearnerPath.js'
import { AssignmentRepository } from './ports/AssignmentRepository.js'
import { PathReader } from './ports/PathReader.js'
import { PreparationAccess } from './PreparationAccess.js'
import { StalePathConfiguration } from './PreparationApplicationErrors.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly change: GoalChange
}

export const execute = Effect.fn('Preparation.ChangeGoalCommand.execute')(function* ({
  userId,
  pathId,
  change,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const preparationAccess = yield* PreparationAccess
  const qualificationPaths = yield* QualificationPaths
  const examSelection = yield* ExamSelection
  const pathReader = yield* PathReader
  const assignmentRepository = yield* AssignmentRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)

      const path = yield* preparationAccess.require(userId, pathId)

      const previous =
        change.expectedVersion === path.goal.version
          ? Option.none()
          : yield* pathReader.findGoal(userId, pathId, change.expectedVersion)

      const decided = yield* GoalChangePolicy.decideGoalChange(path.goal, change, previous)
      const outcome: PathOutcome = { qualificationPathId: pathId, existing: true, archived: false }

      if (Option.isNone(decided)) {
        return outcome
      }

      const { isNewSession, ...goal } = decided.value

      yield* qualificationPaths.lockShared(pathId)

      if (isNewSession) {
        yield* examSelection.lockEligibleSession(pathId, goal.examSessionId, path.accessScope).pipe(
          Effect.catchTags({
            ExamSessionNotSelectable: () => Effect.fail(new StalePathConfiguration()),
          }),
        )
      }

      yield* assignmentRepository.addGoal(userId, pathId, {
        ...goal,
        accessScopeAtChange: path.accessScope,
      })

      return outcome
    }),
  )
})
