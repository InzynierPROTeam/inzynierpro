import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { deleteExamSessionOperation } from '@inzpro/domain/modules/staff/staff-activity'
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
  readonly sessionId: ExamSessionId
}

export const execute = Effect.fn('Qualifications.DeleteExamSessionCommand.execute')(function* (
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
        const deletion = yield* chamberDirectoryRepository.deleteSession(input.sessionId)

        if (deletion === recordMissing) {
          return yield* new ChamberRecordNotFound()
        }

        if (deletion === recordInUse) {
          return yield* new ChamberRecordInUse()
        }
      }),
      () => ({ operation: deleteExamSessionOperation, resourceId: input.sessionId }),
    ),
  )
})
