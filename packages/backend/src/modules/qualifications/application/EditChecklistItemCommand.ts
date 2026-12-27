import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import { editChecklistItemOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { ChecklistItemEntry } from '../domain/ManagedProcess.js'
import { ProcessEditingRepository } from './ports/ProcessEditingRepository.js'
import { ChamberRecordNotFound, ChecklistOrderTaken } from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: ChecklistItemId
  readonly entry: ChecklistItemEntry
}

export const execute = Effect.fn('Qualifications.EditChecklistItemCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const processEditingRepository = yield* ProcessEditingRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      chambersManagePermission,
      Effect.gen(function* () {
        const { itemId, entry } = input
        const chamber = yield* processEditingRepository.lockItemChamber(itemId)

        if (Option.isNone(chamber)) {
          return yield* new ChamberRecordNotFound()
        }

        const chamberId = chamber.value

        if (
          Option.isSome(entry.stageId) &&
          !(yield* processEditingRepository.hasStage(chamberId, entry.stageId.value))
        ) {
          return yield* new ChamberRecordNotFound()
        }

        if (
          yield* processEditingRepository.isItemOrderTaken(
            chamberId,
            entry.sortOrder,
            Option.some(itemId),
          )
        ) {
          return yield* new ChecklistOrderTaken()
        }

        yield* processEditingRepository.saveItem(itemId, entry, yield* DateTime.now)
      }),
      () => ({ operation: editChecklistItemOperation, resourceId: input.itemId }),
    ),
  )
})
