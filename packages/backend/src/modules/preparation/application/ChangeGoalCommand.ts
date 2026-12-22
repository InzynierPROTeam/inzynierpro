import type { UserId } from '@inzpro/domain/modules/identity/user'
import { nextUserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Equal } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { CalendarLockService } from '~backend/modules/exam-calendar/application/CalendarLockService.js'
import { ExamCalendarReader } from '~backend/modules/exam-calendar/application/ExamCalendarReader.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import {
  StaleExamGoal,
  StalePathConfiguration,
} from '~backend/modules/preparation/domain/Errors.js'
import type { GoalChange } from '~backend/modules/preparation/domain/PreparationModel.js'
import { PathLockService } from '~backend/modules/qualification-paths/application/PathLockService.js'

import { requirePathAccess } from './PathAccessPolicy.js'
import { PreparationRepository } from './PreparationRepository.js'

export const changeGoal = Effect.fn('Preparation.changeGoal')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  change: GoalChange,
) {
  const preparationRepository = yield* PreparationRepository
  const transaction = yield* Transaction
  const examCalendarReader = yield* ExamCalendarReader
  const calendarLockService = yield* CalendarLockService
  const userLockService = yield* UserLockService
  const pathLockService = yield* PathLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)
      const path = yield* requirePathAccess(userId, pathId)

      const unchanged =
        change.examSessionId === path.goal.examSessionId &&
        Equal.equals(change.oralExamDate, path.goal.oralExamDate)

      if (unchanged) {
        return { qualificationPathId: pathId, existing: true, archived: false }
      }

      if (change.expectedVersion !== path.goal.version) {
        return yield* new StaleExamGoal()
      }

      yield* pathLockService.lock(pathId)
      yield* calendarLockService.lockSession(change.examSessionId)

      if (
        change.examSessionId !== path.goal.examSessionId &&
        !(yield* examCalendarReader.isEligible(pathId, change.examSessionId, path.accessScope))
      ) {
        return yield* new StalePathConfiguration()
      }

      yield* preparationRepository.appendGoal(
        userId,
        pathId,
        nextUserExamGoalVersion(path.goal.version),
        change.examSessionId,
        path.accessScope,
        change.oralExamDate,
      )

      return { qualificationPathId: pathId, existing: true, archived: false }
    }),
  )
})
