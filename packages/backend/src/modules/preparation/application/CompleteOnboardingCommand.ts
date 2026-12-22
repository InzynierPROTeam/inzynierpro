import type { UserId } from '@inzpro/domain/modules/identity/user'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { initialUserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { CalendarLockService } from '~backend/modules/exam-calendar/application/CalendarLockService.js'
import { ExamCalendarReader } from '~backend/modules/exam-calendar/application/ExamCalendarReader.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import {
  StalePathConfiguration,
  UserPathLimitReached,
} from '~backend/modules/preparation/domain/Errors.js'
import type { PathConfiguration } from '~backend/modules/preparation/domain/PreparationModel.js'
import { PathLockService } from '~backend/modules/qualification-paths/application/PathLockService.js'
import { QualificationPathsReader } from '~backend/modules/qualification-paths/application/QualificationPathsReader.js'

import { PreparationReader } from './PreparationReader.js'
import { PreparationRepository } from './PreparationRepository.js'

export const completeOnboarding = Effect.fn('Preparation.completeOnboarding')(function* (
  userId: UserId,
  config: PathConfiguration,
) {
  const preparationRepository = yield* PreparationRepository
  const transaction = yield* Transaction
  const preparationReader = yield* PreparationReader
  const qualificationPathsReader = yield* QualificationPathsReader
  const examCalendarReader = yield* ExamCalendarReader
  const calendarLockService = yield* CalendarLockService
  const userLockService = yield* UserLockService
  const pathLockService = yield* PathLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)
      const resolved = yield* qualificationPathsReader.resolve(config)

      if (Option.isNone(resolved)) {
        return yield* new StalePathConfiguration()
      }

      const path = resolved.value
      const existing = yield* preparationReader.path(userId, path.id)

      if (Option.isSome(existing)) {
        return { qualificationPathId: path.id, existing: true, archived: existing.value.archived }
      }

      if ((yield* preparationReader.assignmentCount(userId)) >= maxUserQualificationPaths) {
        return yield* new UserPathLimitReached()
      }

      yield* pathLockService.lock(path.id)
      yield* calendarLockService.lockSession(config.examSessionId)
      const current = yield* qualificationPathsReader.resolve(config)

      if (
        Option.isNone(current) ||
        current.value.id !== path.id ||
        !(yield* examCalendarReader.isEligible(path.id, config.examSessionId, config.accessScope))
      ) {
        return yield* new StalePathConfiguration()
      }

      yield* preparationRepository.insert(userId, path.id, config.accessScope)
      yield* preparationRepository.appendGoal(
        userId,
        path.id,
        initialUserExamGoalVersion,
        config.examSessionId,
        config.accessScope,
        config.oralExamDate,
      )

      return { qualificationPathId: path.id, existing: false, archived: false }
    }),
  )
})
