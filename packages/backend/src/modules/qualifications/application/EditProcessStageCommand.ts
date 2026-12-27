import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ProcessStageId } from '@inzpro/domain/modules/qualification-process/process-stage'
import { editProcessStageOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { ProcessStageEntry } from '../domain/ManagedProcess.js'
import { ProcessEditingRepository } from './ports/ProcessEditingRepository.js'
import { ChamberRecordNotFound, ProcessStageOrderTaken } from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly stageId: ProcessStageId
  readonly entry: ProcessStageEntry
}

export const execute = Effect.fn('Qualifications.EditProcessStageCommand.execute')(function* (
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
        const chamber = yield* processEditingRepository.lockStageChamber(input.stageId)

        if (Option.isNone(chamber)) {
          return yield* new ChamberRecordNotFound()
        }

        if (
          yield* processEditingRepository.isStageOrderTaken(
            chamber.value,
            input.entry.sortOrder,
            Option.some(input.stageId),
          )
        ) {
          return yield* new ProcessStageOrderTaken()
        }

        yield* processEditingRepository.saveStage(input.stageId, input.entry, yield* DateTime.now)
      }),
      () => ({ operation: editProcessStageOperation, resourceId: input.stageId }),
    ),
  )
})
