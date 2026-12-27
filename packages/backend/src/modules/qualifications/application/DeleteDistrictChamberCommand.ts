import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { deleteDistrictChamberOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import {
  ChamberDirectoryRepository,
  recordInUse,
  recordMissing,
} from './ports/ChamberDirectoryRepository.js'
import { ChamberRecordInUse, ChamberRecordNotFound } from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly districtChamberId: DistrictChamberId
}

export const execute = Effect.fn('Qualifications.DeleteDistrictChamberCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const chamberDirectoryRepository = yield* ChamberDirectoryRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      chambersManagePermission,
      Effect.gen(function* () {
        const deletion = yield* chamberDirectoryRepository.deleteDistrictChamber(
          input.districtChamberId,
        )

        if (deletion === recordMissing) {
          return yield* new ChamberRecordNotFound()
        }

        if (deletion === recordInUse) {
          return yield* new ChamberRecordInUse()
        }
      }),
      () => ({ operation: deleteDistrictChamberOperation, resourceId: input.districtChamberId }),
    ),
  )
})
