import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'

import { requirePathAccess } from './PathAccessPolicy.js'
import { PreparationRepository } from './PreparationRepository.js'

export const archivePath = Effect.fn('Preparation.archivePath')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const preparationRepository = yield* PreparationRepository
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)
      const assignment = yield* requirePathAccess(userId, pathId, { includeArchived: true })

      if (!assignment.archived) {
        yield* preparationRepository.archive(userId, pathId)
      }

      return { qualificationPathId: pathId, existing: true, archived: true }
    }),
  )
})
