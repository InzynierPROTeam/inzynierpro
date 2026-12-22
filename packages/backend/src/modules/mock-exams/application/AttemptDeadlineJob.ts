import { DateTime, Effect } from 'effect'
import { MockExamWriteError } from '~backend/modules/mock-exams/application/Errors.js'
import { AttemptDeadlineJob } from '~backend/modules/mock-exams/domain/AttemptDeadlineModel.js'

import { AttemptDeadlineQueue } from './AttemptDeadlineQueue.js'
import { finishAttemptAtDeadline } from './FinishAtDeadlineCommand.js'

export const scheduleAttemptDeadline = Effect.fn('MockExams.scheduleAttemptDeadline')(function* (
  job: AttemptDeadlineJob,
) {
  const attemptDeadlineQueue = yield* AttemptDeadlineQueue
  const now = yield* DateTime.now

  yield* attemptDeadlineQueue
    .offer(job, { delay: DateTime.distance(now, job.deadline) })
    .pipe(Effect.mapError(cause => new MockExamWriteError({ cause })))
})

export const processAttemptDeadlines = Effect.gen(function* () {
  const attemptDeadlineQueue = yield* AttemptDeadlineQueue

  return yield* attemptDeadlineQueue.process(finishAttemptAtDeadline)
})
