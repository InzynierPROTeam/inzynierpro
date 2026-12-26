import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type {
  ChecklistItemId,
  UserQualificationChecklistId,
} from '@inzpro/domain/modules/qualification-process/checklist'
import { DateTime, Effect } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as ChecklistPolicy from '../domain/ChecklistPolicy.js'
import { openCurrentChecklist } from './CurrentChecklist.js'
import { ChecklistRepository } from './ports/ChecklistRepository.js'
import { PreparationAccess } from './PreparationAccess.js'
import { ChecklistItemNotFound, ChecklistNotCurrent } from './PreparationApplicationErrors.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly checklistId: UserQualificationChecklistId
  readonly itemId: ChecklistItemId
}

export const execute = Effect.fn('Preparation.TickChecklistItemCommand.execute')(function* ({
  userId,
  pathId,
  checklistId,
  itemId,
}: Input) {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const preparationAccess = yield* PreparationAccess
  const checklistRepository = yield* ChecklistRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* userLocks.lockUser(userId)

      const path = yield* preparationAccess.require(userId, pathId)
      const { checklist, items, ticks } = yield* openCurrentChecklist(userId, pathId, path)

      if (checklist.id !== checklistId) {
        return yield* new ChecklistNotCurrent()
      }

      if (!items.some(item => item.id === itemId)) {
        return yield* new ChecklistItemNotFound()
      }

      if (ticks.some(tick => tick.itemId === itemId)) {
        return ChecklistPolicy.checklistForGoal(checklist, path.goal, items, ticks)
      }

      const tickedAt = yield* DateTime.now

      yield* checklistRepository.addMarks(userId, pathId, [
        { checklistId, itemId, isTicked: true, changedAt: tickedAt },
      ])

      return ChecklistPolicy.checklistForGoal(checklist, path.goal, items, [
        ...ticks,
        { checklistId, itemId, tickedAt },
      ])
    }),
  )
})
