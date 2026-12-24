import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLocks } from '~backend/modules/identity/public.js'
import { StaleUserQualificationPath } from '~backend/modules/path-reset/domain/Errors.js'
import type { PathReset } from '~backend/modules/path-reset/domain/PathResetModel.js'
import { PathAssignments, PreparationAccess } from '~backend/modules/preparation/public.js'

import { PathLearningStateService } from './PathLearningStateService.js'

export const resetPath = Effect.fn('PathReset.resetPath')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  expectedVersion: UserQualificationPathVersion,
) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const pathAssignments = yield* PathAssignments

  return yield* transaction.run(
    Effect.gen(function* () {
      const pathLearningStateService = yield* PathLearningStateService

      yield* userLocks.lockUser(userId)
      yield* pathAssignments.lockForUpdate(userId, pathId)

      const assignment = yield* PreparationAccess.use(access =>
        access.require(userId, pathId, { includeArchived: true }),
      )

      if (expectedVersion !== assignment.version) {
        return yield* new StaleUserQualificationPath()
      }

      yield* pathLearningStateService.deletePathLearningState(userId, pathId)

      return {
        qualificationPathId: pathId,
        version: yield* pathAssignments.advanceVersion(userId, pathId),
      } satisfies PathReset
    }),
  )
})
