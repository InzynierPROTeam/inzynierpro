import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ProcessStageCode } from '@inzpro/domain/modules/qualification-process/process-stage'
import { createProcessStageOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { ProcessStageEntry } from '../domain/ManagedProcess.js'
import { ProcessEditingRepository } from './ports/ProcessEditingRepository.js'
import {
  ChamberRecordNotFound,
  ProcessStageCodeTaken,
  ProcessStageOrderTaken,
} from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly generalChamberId: GeneralChamberId
  readonly code: ProcessStageCode
  readonly entry: ProcessStageEntry
}

export const execute = Effect.fn('Qualifications.CreateProcessStageCommand.execute')(function* (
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
        const { generalChamberId, code, entry } = input

        if (!(yield* processEditingRepository.lockChamber(generalChamberId))) {
          return yield* new ChamberRecordNotFound()
        }

        if (yield* processEditingRepository.hasStageCode(generalChamberId, code)) {
          return yield* new ProcessStageCodeTaken()
        }

        if (
          yield* processEditingRepository.isStageOrderTaken(
            generalChamberId,
            entry.sortOrder,
            Option.none(),
          )
        ) {
          return yield* new ProcessStageOrderTaken()
        }

        const checkedAt = yield* DateTime.now

        const id = yield* processEditingRepository.createStage(
          { ...entry, generalChamberId, code },
          checkedAt,
        )

        return { id }
      }),
      ({ id }) => ({ operation: createProcessStageOperation, resourceId: id }),
    ),
  )
})
