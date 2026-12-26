import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { PathOutcome } from '../domain/LearnerPath.js'
import { AssignmentRepository } from './ports/AssignmentRepository.js'
import { PreparationAccess } from './PreparationAccess.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('Preparation.ArchivePathCommand.execute')(function* ({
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

      const path = yield* preparationAccess.require(userId, pathId, { includeArchived: true })

      if (!path.archived) {
        yield* assignmentRepository.archive(userId, pathId, yield* DateTime.now)
      }

      return { qualificationPathId: pathId, existing: true, archived: true } satisfies PathOutcome
    }),
  )
})
