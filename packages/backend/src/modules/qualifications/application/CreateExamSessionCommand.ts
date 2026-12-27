import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { createExamSessionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { ExamSessionEntry } from '../domain/ManagedChambers.js'
import { ChamberDirectoryRepository } from './ports/ChamberDirectoryRepository.js'
import { ChamberRecordNotFound } from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly generalChamberId: GeneralChamberId
  readonly entry: ExamSessionEntry
}

export const execute = Effect.fn('Qualifications.CreateExamSessionCommand.execute')(function* (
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
        if (!(yield* chamberDirectoryRepository.hasGeneralChamber(input.generalChamberId))) {
          return yield* new ChamberRecordNotFound()
        }

        const id = yield* chamberDirectoryRepository.createSession(
          input.generalChamberId,
          input.entry,
          yield* DateTime.now,
        )

        return { id }
      }),
      ({ id }) => ({ operation: createExamSessionOperation, resourceId: id }),
    ),
  )
})
