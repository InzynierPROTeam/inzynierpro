import type { UserId } from '@inzpro/domain/modules/identity/user'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { initialUserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { Effect, Option } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { ExamSelection, QualificationPaths } from '~backend/modules/qualifications/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { PathConfiguration, PathOutcome } from '../domain/LearnerPath.js'
import { AssignmentRepository } from './ports/AssignmentRepository.js'
import { PathReader } from './ports/PathReader.js'
import { StalePathConfiguration, UserPathLimitReached } from './PreparationApplicationErrors.js'

type Input = {
  readonly userId: UserId
  readonly configuration: PathConfiguration
}

export const execute = Effect.fn('Preparation.CompleteOnboardingCommand.execute')(function* ({
  userId,
  configuration,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const qualificationPaths = yield* QualificationPaths
  const examSelection = yield* ExamSelection
  const pathReader = yield* PathReader
  const assignmentRepository = yield* AssignmentRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)

      const resolved = yield* qualificationPaths.resolve(configuration)

      if (Option.isNone(resolved)) {
        return yield* new StalePathConfiguration()
      }

      const pathId = resolved.value.id
      const assigned = yield* pathReader.find(userId, pathId)

      if (Option.isSome(assigned)) {
        return {
          qualificationPathId: pathId,
          existing: true,
          archived: assigned.value.archived,
        } satisfies PathOutcome
      }

      if ((yield* pathReader.count(userId)) >= maxUserQualificationPaths) {
        return yield* new UserPathLimitReached()
      }

      yield* qualificationPaths.lockShared(pathId)
      yield* examSelection
        .lockEligibleSession(pathId, configuration.examSessionId, configuration.accessScope)
        .pipe(
          Effect.catchTags({
            ExamSessionNotSelectable: () => Effect.fail(new StalePathConfiguration()),
          }),
        )

      const published = yield* qualificationPaths.resolve(configuration)

      if (Option.isNone(published) || published.value.id !== pathId) {
        return yield* new StalePathConfiguration()
      }

      yield* assignmentRepository.add(userId, pathId, configuration.accessScope)
      yield* assignmentRepository.addGoal(userId, pathId, {
        version: initialUserExamGoalVersion,
        examSessionId: configuration.examSessionId,
        accessScopeAtChange: configuration.accessScope,
        oralExamDate: configuration.oralExamDate,
      })

      return { qualificationPathId: pathId, existing: false, archived: false } satisfies PathOutcome
    }),
  )
})
