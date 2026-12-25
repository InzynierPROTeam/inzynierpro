import { expect } from '@effect/vitest'
import { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { DateTime, Effect, Layer, Ref, Schedule } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'
import { isKeptAfterFailure } from '~backend/testing/JobRetries.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { onOwnServer } from '~backend/testing/OwnServer.js'
import { integration } from '~backend/testing/SharedApi.js'

import { AttemptDeadlineScheduler } from '../../application/ports/AttemptDeadlineScheduler.js'
import * as AttemptFixtures from '../../testing/AttemptFixtures.js'
import * as AttemptDeadlineQueue from './AttemptDeadlineQueue.js'

const pollInterval = '50 millis'

const queueing = Layer.mergeAll(AttemptDeadlineQueue.layer, JobBacklogReader.layer).pipe(
  Layer.provideMerge(jobQueueStoreLayer({ pollInterval })),
)

integration('AttemptDeadlineQueue', shared => {
  shared.layer(Layer.mergeAll(onTestDatabase(queueing), SecureRandom.layerWebCrypto))(it => {
    it.effect('hands over one job per deadline, and only once it has passed', () =>
      Effect.gen(function* () {
        const attemptDeadlineScheduler = yield* AttemptDeadlineScheduler
        const attemptDeadlineQueue = yield* AttemptDeadlineQueue.AttemptDeadlineQueue
        const jobBacklogReader = yield* JobBacklogReader
        const secureRandom = yield* SecureRandom.SecureRandom
        const attemptId = MockExamAttemptId.make(yield* secureRandom.uuidV7())
        const now = yield* DateTime.now
        const { userId, pathId } = AttemptFixtures.attemptKey

        const passed = {
          attemptId,
          userId,
          pathId,
          deadline: DateTime.subtract(now, { minutes: 1 }),
        }

        const ahead = { ...passed, deadline: DateTime.add(now, { hours: 1 }) }

        const jobOf = ({ deadline }: typeof passed) => ({
          queue: attemptDeadlineQueue.name,
          id: `attempt-deadline:${attemptId}:${DateTime.formatIso(deadline)}`,
        })

        yield* Effect.forEach([passed, passed, ahead], attemptDeadlineScheduler.schedule)

        const taken = yield* Ref.make<ReadonlyArray<typeof passed>>([])

        yield* Effect.forkScoped(
          attemptDeadlineQueue.process(job =>
            job.attemptId === attemptId ? Ref.update(taken, jobs => [...jobs, job]) : Effect.void,
          ),
        )

        yield* jobBacklogReader.isPending(jobOf(passed)).pipe(
          Effect.filterOrFail(pending => !pending),
          Effect.retry(Schedule.spaced(pollInterval)),
        )

        expect(yield* Ref.get(taken)).toEqual([passed])
        expect(yield* jobBacklogReader.isPending(jobOf(ahead))).toBe(true)
      }),
    )
  })
})

integration('a failed job of the attempt deadlines', it => {
  it.effect('is kept for another attempt', () =>
    Effect.gen(function* () {
      const attemptDeadlineQueue = yield* AttemptDeadlineQueue.AttemptDeadlineQueue
      const { userId, pathId } = AttemptFixtures.attemptKey
      const attemptId = MockExamAttemptId.make('0198a000-0000-7000-8000-0000000000d1')
      const deadline = yield* DateTime.now

      expect(
        yield* isKeptAfterFailure(attemptDeadlineQueue, { attemptId, userId, pathId, deadline }),
      ).toBe(true)
    }).pipe(Effect.provide(onOwnServer('retry_deadlines', queueing))),
  )
})
