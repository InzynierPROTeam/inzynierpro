import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as ChecklistPolicy from '../domain/ChecklistPolicy.js'
import { openCurrentChecklist } from './CurrentChecklist.js'
import { PreparationAccess } from './PreparationAccess.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('Preparation.OpenChecklistCommand.execute')(function* ({
  userId,
  pathId,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const preparationAccess = yield* PreparationAccess

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)

      const path = yield* preparationAccess.require(userId, pathId)
      const { checklist, items, ticks } = yield* openCurrentChecklist(userId, pathId, path)

      return ChecklistPolicy.checklistForGoal(checklist, path.goal, items, ticks)
    }),
  )
})
