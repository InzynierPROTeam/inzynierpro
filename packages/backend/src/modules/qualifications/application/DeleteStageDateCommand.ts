import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ProcessStageDateId } from '@inzpro/domain/modules/qualification-process/process-stage'
import { deleteStageDateOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { ProcessEditingRepository } from './ports/ProcessEditingRepository.js'
import { ChamberRecordNotFound } from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly dateId: ProcessStageDateId
}

export const execute = Effect.fn('Qualifications.DeleteStageDateCommand.execute')(function* (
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
        const now = yield* DateTime.now

        if (!(yield* processEditingRepository.removeDate(input.dateId, now))) {
          return yield* new ChamberRecordNotFound()
        }
      }),
      () => ({ operation: deleteStageDateOperation, resourceId: input.dateId }),
    ),
  )
})
