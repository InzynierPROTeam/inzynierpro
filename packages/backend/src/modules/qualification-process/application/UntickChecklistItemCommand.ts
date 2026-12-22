import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type {
  ChecklistItemId,
  UserQualificationChecklistId,
} from '@inzpro/domain/modules/qualification-process/checklist'
import { DateTime, Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { ChecklistItemService } from './ChecklistItemService.js'
import { CurrentChecklistService } from './CurrentChecklistService.js'
import { QualificationChecklistRepository } from './QualificationChecklistRepository.js'

export const untickChecklistItem = Effect.fn('QualificationProcess.untickChecklistItem')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  checklistId: UserQualificationChecklistId,
  itemId: ChecklistItemId,
) {
  const transaction = yield* Transaction
  const qualificationChecklistRepository = yield* QualificationChecklistRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      const checklistItemService = yield* ChecklistItemService
      const currentChecklistService = yield* CurrentChecklistService

      const item = yield* checklistItemService.requireCurrentChecklistItem(
        userId,
        pathId,
        checklistId,
        itemId,
      )

      if (item.isTicked) {
        yield* qualificationChecklistRepository.recordMark(userId, pathId, {
          checklistId,
          itemId,
          isTicked: false,
          changedAt: yield* DateTime.now,
        })
      }

      return yield* currentChecklistService.readCurrentChecklist(item.checklist, item.assignment)
    }),
  )
})
