import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { checkExamSessionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { ChamberDirectoryRepository } from './ports/ChamberDirectoryRepository.js'
import { ChamberRecordNotFound } from './QualificationApplicationErrors.js'

type Input = {
  readonly actorId: UserId
  readonly sessionId: ExamSessionId
}

export const execute = Effect.fn('Qualifications.CheckExamSessionCommand.execute')(function* (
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
        const checked = yield* chamberDirectoryRepository.checkSession(
          input.sessionId,
          yield* DateTime.now,
        )

        if (!checked) {
          return yield* new ChamberRecordNotFound()
        }
      }),
      () => ({ operation: checkExamSessionOperation, resourceId: input.sessionId }),
    ),
  )
})
