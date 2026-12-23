import { describe, expect, it } from '@effect/vitest'
import { Deferred, Effect, Layer, Ref } from 'effect'
import { TestClock } from 'effect/testing'

import { FileUploads } from './FileUploads.js'
import { processUploadPurges, scheduleUploadPurges } from './UploadPurgeJob.js'
import { UploadPurgeQueue } from './UploadPurgeQueue.js'

const millisPerHour = 3_600_000

const offeredDuring = Effect.fnUntraced(function* (offer: (id: string) => Effect.Effect<string>) {
  const offered = yield* Ref.make<ReadonlyArray<string>>([])

  const queue = Layer.mock(UploadPurgeQueue)({
    name: 'content-upload-purges',
    offer: (_payload, options) =>
      Ref.update(offered, ids => [...ids, options!.id!]).pipe(Effect.andThen(offer(options!.id!))),
  })

  yield* TestClock.setTime(7 * millisPerHour)
  yield* Effect.forkScoped(scheduleUploadPurges.pipe(Effect.provide(queue)))
  yield* TestClock.adjust('90 minutes')

  return yield* Ref.get(offered)
})

describe('UploadPurgeJob', () => {
  it.effect('offers one purge for every hour, named after the hour', () =>
    Effect.gen(function* () {
      expect(yield* offeredDuring(Effect.succeed)).toEqual([
        'content-upload-purge-7',
        'content-upload-purge-8',
      ])
    }),
  )

  it.effect('keeps scheduling after an hour it could not offer', () =>
    Effect.gen(function* () {
      const offered = yield* offeredDuring(() => Effect.die(new Error('queue is down')))

      expect(offered).toHaveLength(2)
    }),
  )

  it.effect('purges stale uploads for each job it takes', () =>
    Effect.gen(function* () {
      const purges = yield* Ref.make(0)
      const taken = yield* Deferred.make<void>()

      yield* processUploadPurges.pipe(
        Effect.provide(
          Layer.mergeAll(
            Layer.mock(FileUploads)({ purgeStale: Ref.update(purges, count => count + 1) }),
            Layer.mock(UploadPurgeQueue)({
              name: 'content-upload-purges',
              process: handler =>
                Effect.forEach(['first', 'redelivered'], id =>
                  handler({}, { id, attempts: 1 }),
                ).pipe(
                  Effect.withSpan('UploadPurgeQueue.process'),
                  Effect.andThen(Deferred.succeed(taken, undefined)),
                  Effect.andThen(Effect.never),
                ),
            }),
          ),
        ),
        Effect.forkScoped,
      )

      yield* Deferred.await(taken)

      expect(yield* Ref.get(purges)).toBe(2)
    }),
  )
})
