import { chambersManagePermission } from '@inzpro/domain/common/permission'
import { officeContactRecord } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  deleteChamberOfficeOperation,
  deleteChamberWebsiteOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { ContactRecord } from '../domain/ManagedContacts.js'
import { ChamberContactRepository } from './ports/ChamberContactRepository.js'
import { ChamberRecordNotFound } from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly record: ContactRecord
}

export const execute = Effect.fn('Qualifications.DeleteContactRecordCommand.execute')(function* (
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
        if (!(yield* chamberContactRepository.deleteRecord(input.record))) {
          return yield* new ChamberRecordNotFound()
        }
      }),
      () => ({
        operation:
          input.record.type === officeContactRecord
            ? deleteChamberOfficeOperation
            : deleteChamberWebsiteOperation,
        resourceId: input.record.id,
      }),
    ),
  )
})
