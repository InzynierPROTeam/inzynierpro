import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { ChamberWebsiteId } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { editChamberWebsiteOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { WebsiteEntry } from '../domain/ManagedContacts.js'
import { ChamberContactRepository } from './ports/ChamberContactRepository.js'
import { ChamberRecordNotFound } from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly websiteId: ChamberWebsiteId
  readonly entry: WebsiteEntry
}

export const execute = Effect.fn('Qualifications.EditChamberWebsiteCommand.execute')(function* (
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

        const saved = yield* chamberContactRepository.saveWebsite(
          input.websiteId,
          input.entry,
          checkedAt,
        )

        if (!saved) {
          return yield* new ChamberRecordNotFound()
        }
      }),
      () => ({ operation: editChamberWebsiteOperation, resourceId: input.websiteId }),
    ),
  )
})
