import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { createChamberWebsiteOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { ChamberOwner, WebsiteEntry } from '../domain/ManagedContacts.js'
import { ChamberContactRepository } from './ports/ChamberContactRepository.js'
import { ChamberRecordNotFound } from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly owner: ChamberOwner
  readonly entry: WebsiteEntry
}

export const execute = Effect.fn('Qualifications.CreateChamberWebsiteCommand.execute')(function* (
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

        const checkedAt = yield* DateTime.now

        const id = yield* chamberContactRepository.createWebsite(
          input.owner,
          input.entry,
          checkedAt,
        )

        return { id }
      }),
      ({ id }) => ({ operation: createChamberWebsiteOperation, resourceId: id }),
    ),
  )
})
