import { describe, expect, it } from '@effect/vitest'
import { Deferred, Effect, Queue, Ref } from 'effect'
import { TestClock } from 'effect/testing'

import { Supervision } from './Supervision.js'

const failingTimes = (starts: Ref.Ref<number>, failures: number) =>
  Effect.gen(function* () {
    const start = yield* Ref.updateAndGet(starts, count => count + 1)

    if (start <= failures) {
      return yield* Effect.die(new Error('consumer failed'))
    }

    return yield* Effect.never
  })

describe('supervision of worker consumers', () => {
  it.effect('restarts a failed consumer with growing delays and leaves the others running', () =>
    Effect.gen(function* () {
      const failing = yield* Ref.make(0)
      const steady = yield* Ref.make(0)

      const { supervise } = yield* Supervision

      yield* supervise('failing', failingTimes(failing, 2))
      yield* supervise('steady', failingTimes(steady, 0))
      yield* TestClock.adjust('999 millis')

      expect(yield* Ref.get(failing)).toBe(1)

      yield* TestClock.adjust('1 milli')

      expect(yield* Ref.get(failing)).toBe(2)

      yield* TestClock.adjust('2 seconds')

      expect(yield* Ref.get(failing)).toBe(3)
      expect(yield* Ref.get(steady)).toBe(1)
    }).pipe(Effect.provide(Supervision.layer)),
  )

  it.effect('stays healthy when a consumer fails once and restarts', () =>
    Effect.gen(function* () {
      const starts = yield* Ref.make(0)
      const { supervise, isHealthy } = yield* Supervision

      yield* supervise('consumer', failingTimes(starts, 1))
      yield* TestClock.adjust('1 second')

      expect(yield* Ref.get(starts)).toBe(2)
      expect(yield* isHealthy).toBe(true)
    }).pipe(Effect.provide(Supervision.layer)),
  )

  it.effect('is unhealthy while a consumer keeps failing', () =>
    Effect.gen(function* () {
      const starts = yield* Ref.make(0)
      const { supervise, isHealthy } = yield* Supervision

      yield* supervise('consumer', failingTimes(starts, 3))
      yield* TestClock.adjust('3 seconds')

      expect(yield* Ref.get(starts)).toBe(3)
      expect(yield* isHealthy).toBe(false)

      yield* TestClock.adjust('5 minutes')

      expect(yield* isHealthy).toBe(true)
    }).pipe(Effect.provide(Supervision.layer)),
  )

  it.effect('is unhealthy while each failure takes minutes to show', () =>
    Effect.gen(function* () {
      const failures = yield* Queue.unbounded<void>()
      const { supervise, isHealthy } = yield* Supervision

      yield* supervise(
        'consumer',
        Queue.take(failures).pipe(Effect.andThen(Effect.die(new Error('consumer failed')))),
      )

      for (const healthy of [true, true, false]) {
        yield* TestClock.adjust('4 minutes')
        yield* Queue.offer(failures, undefined)
        yield* TestClock.adjust('0 millis')

        expect(yield* isHealthy).toBe(healthy)
      }
    }).pipe(Effect.provide(Supervision.layer)),
  )

  it.effect('starts the delays over once a consumer has run without failing', () =>
    Effect.gen(function* () {
      const starts = yield* Ref.make(0)
      const stopWorking = yield* Deferred.make<void>()
      const { supervise } = yield* Supervision

      yield* supervise(
        'consumer',
        Effect.gen(function* () {
          const start = yield* Ref.updateAndGet(starts, count => count + 1)

          if (start === 3) {
            yield* Deferred.await(stopWorking)
          }

          if (start <= 3) {
            return yield* Effect.die(new Error('consumer failed'))
          }

          return yield* Effect.never
        }),
      )
      yield* TestClock.adjust('3 seconds')
      yield* TestClock.adjust('10 minutes')
      yield* Deferred.succeed(stopWorking, undefined)
      yield* TestClock.adjust('999 millis')

      expect(yield* Ref.get(starts)).toBe(3)

      yield* TestClock.adjust('1 milli')

      expect(yield* Ref.get(starts)).toBe(4)
    }).pipe(Effect.provide(Supervision.layer)),
  )
})
