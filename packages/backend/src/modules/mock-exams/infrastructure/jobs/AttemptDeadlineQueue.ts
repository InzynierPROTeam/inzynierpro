import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, DateTime, Effect, Layer, Schema } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'

import { AttemptDeadlineScheduler } from '../../application/ports/AttemptDeadlineScheduler.js'

const makeAttemptDeadlineQueue = makeJobQueue({
  name: 'mock-exam-attempt-deadlines',
  schema: Schema.Struct({
    attemptId: MockExamAttemptId,
    userId: UserId,
    pathId: QualificationPathId,
    deadline: DateTimeUtc,
  }),
  maxAttempts: 10,
})

export class AttemptDeadlineQueue extends Context.Service<
  AttemptDeadlineQueue,
  Effect.Success<typeof makeAttemptDeadlineQueue>
>()('backend/mock-exams/AttemptDeadlineQueue') {}

export const layer = Layer.effectContext(
  Effect.gen(function* () {
    const queue = yield* makeAttemptDeadlineQueue

    const scheduler = AttemptDeadlineScheduler.of({
      schedule: Effect.fn('MockExams.AttemptDeadlineQueue.schedule')(function* (job) {
        const now = yield* DateTime.now

        yield* queue.offer(job, {
          id: `attempt-deadline:${job.attemptId}:${DateTime.formatIso(job.deadline)}`,
          delay: DateTime.distance(now, job.deadline),
        })
      }, InfrastructureError.wrap('AttemptDeadlineQueue')),
    })

    return Context.make(AttemptDeadlineQueue, queue).pipe(
      Context.add(AttemptDeadlineScheduler, scheduler),
    )
  }),
)
