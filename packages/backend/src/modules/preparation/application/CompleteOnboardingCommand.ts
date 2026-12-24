import type { UserId } from '@inzpro/domain/modules/identity/user'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { initialUserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import {
  StalePathConfiguration,
  UserPathLimitReached,
} from '~backend/modules/preparation/domain/Errors.js'
import type { PathConfiguration } from '~backend/modules/preparation/domain/PreparationModel.js'
import { ExamSelection, QualificationPaths } from '~backend/modules/qualifications/public.js'

import { PreparationReader } from './PreparationReader.js'
import { PreparationRepository } from './PreparationRepository.js'

export const completeOnboarding = Effect.fn('Preparation.completeOnboarding')(function* (
  userId: UserId,
  config: PathConfiguration,
) {
  const preparationRepository = yield* PreparationRepository
  const transaction = yield* Transaction
  const preparationReader = yield* PreparationReader
  const qualificationPaths = yield* QualificationPaths
  const examSelection = yield* ExamSelection
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)
      const resolved = yield* qualificationPaths.resolve(config)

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

      yield* qualificationPaths.lockShared(path.id)
      yield* examSelection
        .lockEligibleSession(path.id, config.examSessionId, config.accessScope)
        .pipe(
          Effect.catchTags({
            ExamSessionNotSelectable: () => Effect.fail(new StalePathConfiguration()),
          }),
        )

      const current = yield* qualificationPaths.resolve(config)

      if (Option.isNone(current) || current.value.id !== path.id) {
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
