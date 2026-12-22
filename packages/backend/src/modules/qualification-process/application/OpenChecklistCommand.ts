import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

import { CurrentChecklistService } from './CurrentChecklistService.js'

export const openChecklist = Effect.fn('QualificationProcess.openChecklist')(function* (
  userId: UserId,
  pathId: QualificationPathId,
) {
  const transaction = yield* Transaction
  const userLockService = yield* UserLockService

  return yield* transaction.run(
    Effect.gen(function* () {
      const currentChecklistService = yield* CurrentChecklistService

      yield* userLockService.lockUser(userId)
      const assignment = yield* requirePathAccess(userId, pathId)

      const checklist = yield* currentChecklistService.openCurrentChecklist(
        userId,
        pathId,
        assignment,
      )

      return yield* currentChecklistService.readCurrentChecklist(checklist, assignment)
    }),
  )
})
