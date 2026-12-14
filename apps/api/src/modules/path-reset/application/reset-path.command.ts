import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { Transaction } from '~api/lib/transaction.js'
import { UserLockService } from '~api/modules/identity/application/user-lock.service.js'
import { StaleUserQualificationPath } from '~api/modules/path-reset/domain/errors.js'
import type { PathReset } from '~api/modules/path-reset/domain/path-reset.model.js'
import { AssignmentService } from '~api/modules/preparation/application/assignment.service.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'

import { PathLearningStateService } from './path-learning-state.service.js'

export const resetPath = Effect.fn('PathReset.resetPath')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  expectedVersion: UserQualificationPathVersion,
) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService
  const assignmentService = yield* AssignmentService

  return yield* transaction.run(
    Effect.gen(function* () {
      const pathLearningStateService = yield* PathLearningStateService

      yield* userLockService.lockUser(userId)
      yield* assignmentService.lockForUpdate(userId, pathId)
      const assignment = yield* requirePathAccess(userId, pathId, { includeArchived: true })

      if (expectedVersion !== assignment.version) {
        return yield* new StaleUserQualificationPath()
      }

      yield* pathLearningStateService.deletePathLearningState(userId, pathId)

      return {
        qualificationPathId: pathId,
        version: yield* assignmentService.advanceVersion(userId, pathId),
      } satisfies PathReset
    }),
  )
})
