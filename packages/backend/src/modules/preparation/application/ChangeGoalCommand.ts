import type { UserId } from '@inzpro/domain/modules/identity/user'
import { nextUserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Equal } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { CalendarLockService } from '~api/modules/exam-calendar/application/calendar-lock.service.js'
import { ExamCalendarReader } from '~api/modules/exam-calendar/application/exam-calendar.reader.js'
import { UserLockService } from '~api/modules/identity/application/user-lock.service.js'
import { StaleExamGoal, StalePathConfiguration } from '~api/modules/preparation/domain/errors.js'
import type { GoalChange } from '~api/modules/preparation/domain/preparation.model.js'
import { PathLockService } from '~api/modules/qualification-paths/application/path-lock.service.js'

import { requirePathAccess } from './path-access.policy.js'
import { PreparationRepository } from './preparation.repository.js'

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
