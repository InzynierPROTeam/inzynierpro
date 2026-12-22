import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'

import { requirePathAccess } from './PathAccessPolicy.js'
import { PreparationRepository } from './PreparationRepository.js'

export const restorePath = Effect.fn('Preparation.restorePath')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const preparationRepository = yield* PreparationRepository
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLockService.lockUser(userId)
      yield* requirePathAccess(userId, pathId, { includeArchived: true })
      yield* preparationRepository.restore(userId, pathId)

      return { qualificationPathId: pathId, existing: true, archived: false }
    }),
  )
})
