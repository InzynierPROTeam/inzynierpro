import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { DistrictChamberCode } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { createDistrictChamberOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { generalChamberCodeOf } from '../domain/DistrictChamber.js'
import type { DistrictChamberEntry } from '../domain/ManagedChambers.js'
import { ChamberDirectoryRepository } from './ports/ChamberDirectoryRepository.js'
import {
  ChamberRecordNotFound,
  DistrictChamberCodeTaken,
  DistrictChamberOrderTaken,
} from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly code: DistrictChamberCode
  readonly entry: DistrictChamberEntry
}

export const execute = Effect.fn('Qualifications.CreateDistrictChamberCommand.execute')(function* (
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
        const generalChamber = yield* chamberDirectoryRepository.lockGeneralChamber(
          generalChamberCodeOf(input.code),
        )

        if (Option.isNone(generalChamber)) {
          return yield* new ChamberRecordNotFound()
        }

        if (yield* chamberDirectoryRepository.hasDistrictChamberCode(input.code)) {
          return yield* new DistrictChamberCodeTaken()
        }

        if (
          yield* chamberDirectoryRepository.isDistrictOrderTaken(
            generalChamber.value,
            input.entry.sortOrder,
            Option.none(),
          )
        ) {
          return yield* new DistrictChamberOrderTaken()
        }

        const id = yield* chamberDirectoryRepository.createDistrictChamber(
          { ...input.entry, code: input.code, generalChamberId: generalChamber.value },
          yield* DateTime.now,
        )

        return { id }
      }),
      ({ id }) => ({ operation: createDistrictChamberOperation, resourceId: id }),
    ),
  )
})
