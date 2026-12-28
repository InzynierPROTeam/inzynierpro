import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { editExamSessionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { ExamDateAnnouncements } from '~backend/modules/notifications/public.js'
import { LearnerPaths } from '~backend/modules/preparation/public.js'
import {
  type ExamSessionEntry,
  ExamSessionEditing,
} from '~backend/modules/qualifications/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

type Input = {
  readonly actorId: UserId
  readonly sessionId: ExamSessionId
  readonly entry: ExamSessionEntry
}

const notifyLearners = Effect.fnUntraced(function* ({ sessionId, entry }: Input) {
  const learnerPaths = yield* LearnerPaths
  const examDateAnnouncements = yield* ExamDateAnnouncements

  yield* examDateAnnouncements.announce({ ...entry, sessionId }, (after, limit) =>
    learnerPaths.sessionLearners(sessionId, after, limit),
  )
})

export const execute = Effect.fn('ExamDateChanges.EditExamSessionCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const examSessionEditing = yield* ExamSessionEditing

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      chambersManagePermission,
      Effect.gen(function* () {
        const { announcesWrittenDate } = yield* examSessionEditing.edit(
          input.sessionId,
          input.entry,
        )

        if (announcesWrittenDate) {
          yield* notifyLearners(input)
        }
      }),
      () => ({ operation: editExamSessionOperation, resourceId: input.sessionId }),
    ),
  )
})
