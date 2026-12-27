import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { examDateChangeNotification } from '@inzpro/domain/modules/notifications/notification'
import { editExamSessionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Array as Arr, DateTime, Effect, Option } from 'effect'
import { NotificationDelivery } from '~backend/modules/notifications/public.js'
import { LearnerPaths } from '~backend/modules/preparation/public.js'
import {
  type ExamSessionEntry,
  ExamSessionEditing,
} from '~backend/modules/qualifications/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

const learnerBatchSize = 500

type Input = {
  readonly actorId: UserId
  readonly sessionId: ExamSessionId
  readonly entry: ExamSessionEntry
}

const notifyLearners = Effect.fnUntraced(function* ({ sessionId, entry }: Input) {
  const learnerPaths = yield* LearnerPaths
  const notificationDelivery = yield* NotificationDelivery
  const createdAt = yield* DateTime.now

  let after = Option.none<UserId>()
  let learnerCount = 0

  do {
    const learners = yield* learnerPaths.sessionLearners(sessionId, after, learnerBatchSize)

    yield* Effect.forEach(
      Object.entries(Arr.groupBy(learners, learner => learner.qualificationPathId)),
      ([, pathLearners]) =>
        notificationDelivery.deliver(
          pathLearners.map(learner => learner.userId),
          {
            kind: examDateChangeNotification,
            examSessionId: sessionId,
            sessionName: entry.name,
            qualificationPathId: pathLearners[0].qualificationPathId,
            writtenAt: entry.writtenAt,
            isConfirmed: entry.isConfirmed,
          },
          createdAt,
        ),
    )

    learnerCount = learners.length
    after = Option.map(Arr.last(learners), learner => learner.userId)
  } while (learnerCount === learnerBatchSize)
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
