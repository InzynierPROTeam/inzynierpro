import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { checkDistrictChamberOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { ChamberDirectoryRepository } from './ports/ChamberDirectoryRepository.js'
import { ChamberRecordNotFound } from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly districtChamberId: DistrictChamberId
}

export const execute = Effect.fn('Qualifications.CheckDistrictChamberCommand.execute')(function* (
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
        const checked = yield* chamberDirectoryRepository.checkDistrictChamber(
          input.districtChamberId,
          yield* DateTime.now,
        )

        if (!checked) {
          return yield* new ChamberRecordNotFound()
        }
      }),
      () => ({ operation: checkDistrictChamberOperation, resourceId: input.districtChamberId }),
    ),
  )
})
