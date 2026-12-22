import { Context, Effect, Layer } from 'effect'
import { makeJobQueue } from '~api/lib/job-queue.js'
import { AttemptDeadlineJob } from '~api/modules/mock-exams/domain/attempt-deadline.model.js'

const makeAttemptDeadlineQueue = makeJobQueue({
  name: 'mock-exam-attempt-deadlines',
  schema: AttemptDeadlineJob,
  maxAttempts: 10,
})

export class AttemptDeadlineQueue extends Context.Service<
  AttemptDeadlineQueue,
  Effect.Success<typeof makeAttemptDeadlineQueue>
>()('api/modules/mock-exams/AttemptDeadlineQueue') {
  static readonly layer = Layer.effect(AttemptDeadlineQueue, makeAttemptDeadlineQueue)
}
