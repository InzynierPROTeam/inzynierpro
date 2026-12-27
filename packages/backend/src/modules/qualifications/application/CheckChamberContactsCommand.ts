import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { checkChamberContactsOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { ChamberOwner } from '../domain/ManagedContacts.js'
import { ChamberContactRepository } from './ports/ChamberContactRepository.js'
import { ChamberRecordNotFound } from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly owner: ChamberOwner
}

export const execute = Effect.fn('Qualifications.CheckChamberContactsCommand.execute')(function* (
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
        if (!(yield* chamberContactRepository.lockOwner(input.owner))) {
          return yield* new ChamberRecordNotFound()
        }

        yield* chamberContactRepository.checkChamber(input.owner, yield* DateTime.now)
      }),
      () => ({ operation: checkChamberContactsOperation, resourceId: input.owner.id }),
    ),
  )
})
