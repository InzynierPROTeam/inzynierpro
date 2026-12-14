import { DateTime, Effect } from 'effect'
import { MockExamWriteError } from '~api/modules/mock-exams/application/errors.js'
import { AttemptDeadlineJob } from '~api/modules/mock-exams/domain/attempt-deadline.model.js'

import { AttemptDeadlineQueue } from './attempt-deadline.queue.js'
import { finishAttemptAtDeadline } from './finish-at-deadline.command.js'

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
