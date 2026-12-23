import { describe, expect, it } from '@effect/vitest'
import { Duration, Effect, Layer, Option, Ref } from 'effect'
import { TestClock } from 'effect/testing'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { ConsumedQueues } from '~backend/runtime/jobs/ConsumedQueues.js'
import type { JobBacklog } from '~backend/runtime/jobs/JobBacklogModel.js'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'

import { BacklogWatch } from './BacklogWatch.js'

const queue = 'emails'

const untaken: JobBacklog = {
  queue,
  ready: 1,
  scheduled: 0,
  running: 0,
  completed: 0,
  failed: 0,
  oldestReadyAge: Option.some(Duration.minutes(2)),
  lastSettledAge: Option.none(),
}

const unreadable = Effect.fail(
  new InfrastructureError({ service: 'JobBacklogReader', cause: new Error('down') }),
)

const watching = Effect.fnUntraced(function* (consumed: ReadonlyArray<string>) {
  const backlog = yield* Ref.make<Effect.Effect<ReadonlyArray<JobBacklog>, InfrastructureError>>(
    Effect.succeed([untaken]),
  )

  const reader = Layer.mock(JobBacklogReader)({
    backlog: Effect.flatten(Ref.get(backlog)),
    recentFailures: Effect.succeed([]),
  })

  const backlogWatch = yield* BacklogWatch

  const consumedQueues = yield* ConsumedQueues
  yield* Effect.forEach(consumed, consumedQueues.register)

  const healthBefore = yield* backlogWatch.isHealthy

  yield* Effect.forkScoped(backlogWatch.watch.pipe(Effect.provide(reader)))
  yield* backlogWatch.firstRead

  return { backlog, healthBefore, isHealthy: backlogWatch.isHealthy }
})

const watchLayer = BacklogWatch.layer.pipe(Layer.provideMerge(ConsumedQueues.layer))

const nextRead = TestClock.adjust('1 minute')

describe('BacklogWatch', () => {
  it.effect('is healthy only once it has read the backlog, and while it keeps reading', () =>
    Effect.gen(function* () {
      const { backlog, healthBefore, isHealthy } = yield* watching([])
      const afterReading = yield* isHealthy

      yield* Ref.set(backlog, unreadable)
      yield* TestClock.adjust('2 minutes')

      const shortlyAfterFailing = yield* isHealthy

      yield* nextRead

      expect([healthBefore, afterReading, shortlyAfterFailing, yield* isHealthy]).toEqual([
        false,
        true,
        true,
        false,
      ])
    }).pipe(Effect.provide(watchLayer)),
  )

  it.effect('is unhealthy while a consumed queue stays untaken from one read to the next', () =>
    Effect.gen(function* () {
      const { backlog, isHealthy } = yield* watching([queue])
      const atFirstSight = yield* isHealthy

      yield* nextRead

      const stillUntaken = yield* isHealthy

      yield* Ref.set(backlog, Effect.succeed([{ ...untaken, running: 1 }]))
      yield* nextRead

      expect([atFirstSight, stillUntaken, yield* isHealthy]).toEqual([true, false, true])
    }).pipe(Effect.provide(watchLayer)),
  )

  it.effect('does not wait for a worker of a queue it does not consume', () =>
    Effect.gen(function* () {
      const { isHealthy } = yield* watching(['another'])

      yield* nextRead

      expect(yield* isHealthy).toBe(true)
    }).pipe(Effect.provide(watchLayer)),
  )
})
