import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { createChecklistItemOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { ChecklistItemEntry } from '../domain/ManagedProcess.js'
import { ProcessEditingRepository } from './ports/ProcessEditingRepository.js'
import { ChamberRecordNotFound, ChecklistOrderTaken } from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly generalChamberId: GeneralChamberId
  readonly entry: ChecklistItemEntry
}

export const execute = Effect.fn('Qualifications.CreateChecklistItemCommand.execute')(function* (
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
        const { generalChamberId: chamberId, entry } = input

        if (!(yield* processEditingRepository.lockChamber(chamberId))) {
          return yield* new ChamberRecordNotFound()
        }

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
            Option.none(),
          )
        ) {
          return yield* new ChecklistOrderTaken()
        }

        const checkedAt = yield* DateTime.now

        return { id: yield* processEditingRepository.createItem(chamberId, entry, checkedAt) }
      }),
      ({ id }) => ({ operation: createChecklistItemOperation, resourceId: id }),
    ),
  )
})
