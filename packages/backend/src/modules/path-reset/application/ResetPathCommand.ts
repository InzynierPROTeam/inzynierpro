import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { StaleUserQualificationPath } from '~backend/modules/path-reset/domain/Errors.js'
import type { PathReset } from '~backend/modules/path-reset/domain/PathResetModel.js'
import { AssignmentService } from '~backend/modules/preparation/application/AssignmentService.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

import { PathLearningStateService } from './PathLearningStateService.js'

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
