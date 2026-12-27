import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { ChamberOfficeId } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { editChamberOfficeOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { OfficeEntry } from '../domain/ManagedContacts.js'
import { ChamberContactRepository } from './ports/ChamberContactRepository.js'
import { ChamberRecordNotFound } from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly officeId: ChamberOfficeId
  readonly entry: OfficeEntry
}

export const execute = Effect.fn('Qualifications.EditChamberOfficeCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const chamberContactRepository = yield* ChamberContactRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      chambersManagePermission,
      Effect.gen(function* () {
        const checkedAt = yield* DateTime.now

        const saved = yield* chamberContactRepository.saveOffice(
          input.officeId,
          input.entry,
          checkedAt,
        )

        if (!saved) {
          return yield* new ChamberRecordNotFound()
        }
      }),
      () => ({ operation: editChamberOfficeOperation, resourceId: input.officeId }),
    ),
  )
})
