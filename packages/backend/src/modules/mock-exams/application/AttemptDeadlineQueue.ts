import { Context, Effect, Layer } from 'effect'
import { AttemptDeadlineJob } from '~backend/modules/mock-exams/domain/AttemptDeadlineModel.js'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'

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
