import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { editDistrictChamberOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { DistrictChamberEntry } from '../domain/ManagedChambers.js'
import { ChamberDirectoryRepository } from './ports/ChamberDirectoryRepository.js'
import {
  ChamberRecordNotFound,
  DistrictChamberOrderTaken,
} from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly districtChamberId: DistrictChamberId
  readonly entry: DistrictChamberEntry
}

export const execute = Effect.fn('Qualifications.EditDistrictChamberCommand.execute')(function* (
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
        const generalChamber = yield* chamberDirectoryRepository.lockDistrictChamberOwner(
          input.districtChamberId,
        )

        if (Option.isNone(generalChamber)) {
          return yield* new ChamberRecordNotFound()
        }

        if (
          yield* chamberDirectoryRepository.isDistrictOrderTaken(
            generalChamber.value,
            input.entry.sortOrder,
            Option.some(input.districtChamberId),
          )
        ) {
          return yield* new DistrictChamberOrderTaken()
        }

        yield* chamberDirectoryRepository.saveDistrictChamber(
          input.districtChamberId,
          input.entry,
          yield* DateTime.now,
        )
      }),
      () => ({ operation: editDistrictChamberOperation, resourceId: input.districtChamberId }),
    ),
  )
})
