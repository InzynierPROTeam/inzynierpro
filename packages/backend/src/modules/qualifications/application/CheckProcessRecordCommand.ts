import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  processStageRecord,
  stageDateRecord,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import {
  checkChecklistItemOperation,
  checkProcessStageOperation,
  checkStageDateOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { ProcessRecord } from '../domain/ManagedProcess.js'
import { ProcessEditingRepository } from './ports/ProcessEditingRepository.js'
import { ChamberRecordNotFound } from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly record: ProcessRecord
}

const checkOperationOf = (record: ProcessRecord) => {
  if (record.type === processStageRecord) {
    return checkProcessStageOperation
  }

  return record.type === stageDateRecord ? checkStageDateOperation : checkChecklistItemOperation
}

export const execute = Effect.fn('Qualifications.CheckProcessRecordCommand.execute')(function* (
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
        const checkedAt = yield* DateTime.now

        if (!(yield* processEditingRepository.checkRecord(input.record, checkedAt))) {
          return yield* new ChamberRecordNotFound()
        }
      }),
      () => ({ operation: checkOperationOf(input.record), resourceId: input.record.id }),
    ),
  )
})
