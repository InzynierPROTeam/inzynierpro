import { describe, expect, it } from '@effect/vitest'
import { Effect, FileSystem, Layer, PlatformError, Ref } from 'effect'
import { TestClock } from 'effect/testing'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { readHeartbeat, writeHeartbeats } from './Heartbeat.js'
import { WorkerReleases } from './WorkerReleases.js'

const file = '/heartbeat.json'

const inMemoryFiles = Layer.sync(FileSystem.FileSystem, () => {
  const files = new Map<string, string>()

  return FileSystem.makeNoop({
    writeFileString: (path, content) => Effect.sync(() => void files.set(path, content)),
    readFileString: path => {
      const content = files.get(path)

      return content === undefined
        ? Effect.fail(PlatformError.badArgument({ module: 'FileSystem', method: 'readFileString' }))
        : Effect.succeed(content)
    },
  })
})

const reportingTo = (report: (release: string) => Effect.Effect<void, InfrastructureError>) =>
  Layer.mock(WorkerReleases)({ report })

const reporting = Effect.gen(function* () {
  const healthy = yield* Ref.make(true)
  const reported = yield* Ref.make<ReadonlyArray<string>>([])

  yield* Effect.forkScoped(
    writeHeartbeats(file, 'release', Ref.get(healthy)).pipe(
      Effect.provide(
        reportingTo(release => Ref.update(reported, current => [...current, release])),
      ),
    ),
  )

  return { healthy, reported }
})

describe('worker heartbeat', () => {
  it.effect('reports a worker alive while it keeps writing and not after it stops', () =>
    Effect.gen(function* () {
      const healthy = yield* Ref.make(true)

      expect(yield* readHeartbeat(file)).toStrictEqual({ 'app.worker.alive': false })

      yield* Effect.forkScoped(writeHeartbeats(file, 'release', Ref.get(healthy)))
      yield* TestClock.adjust('5 minutes')

      expect(yield* readHeartbeat(file)).toStrictEqual({
        'app.worker.alive': true,
        'app.worker.release': 'release',
        'app.worker.heartbeat_age_seconds': 0,
      })

      yield* Ref.set(healthy, false)
      yield* TestClock.adjust('2 minutes')

      expect(yield* readHeartbeat(file)).toMatchObject({
        'app.worker.alive': false,
        'app.worker.heartbeat_age_seconds': 120,
      })
    }).pipe(Effect.provide([inMemoryFiles, reportingTo(() => Effect.void)])),
  )

  it.effect('reports its release only after staying healthy for the settle period', () =>
    Effect.gen(function* () {
      const { reported } = yield* reporting

      yield* TestClock.adjust('3 minutes')

      expect(yield* Ref.get(reported)).toStrictEqual([])

      yield* TestClock.adjust('1 minute')

      expect(yield* Ref.get(reported)).toStrictEqual(['release'])

      yield* TestClock.adjust('30 seconds')

      expect(yield* Ref.get(reported)).toStrictEqual(['release', 'release', 'release'])
    }).pipe(Effect.provide(inMemoryFiles)),
  )

  it.effect('never reports when it turns unhealthy inside the settle period', () =>
    Effect.gen(function* () {
      const { healthy, reported } = yield* reporting

      yield* TestClock.adjust('3 minutes')
      yield* Ref.set(healthy, false)
      yield* TestClock.adjust('10 minutes')

      expect(yield* Ref.get(reported)).toStrictEqual([])
    }).pipe(Effect.provide(inMemoryFiles)),
  )

  it.effect('starts the settle period again after an unhealthy spell', () =>
    Effect.gen(function* () {
      const { healthy, reported } = yield* reporting

      yield* TestClock.adjust('3 minutes')
      yield* Ref.set(healthy, false)
      yield* TestClock.adjust('15 seconds')
      yield* Ref.set(healthy, true)
      yield* TestClock.adjust('3 minutes')

      expect(yield* Ref.get(reported)).toStrictEqual([])

      yield* TestClock.adjust('75 seconds')

      expect(yield* Ref.get(reported)).not.toStrictEqual([])
    }).pipe(Effect.provide(inMemoryFiles)),
  )

  it.effect('stays alive while its release cannot be reported', () =>
    Effect.gen(function* () {
      yield* Effect.forkScoped(writeHeartbeats(file, 'release', Effect.succeed(true)))
      yield* TestClock.adjust('5 minutes')

      expect(yield* readHeartbeat(file)).toMatchObject({ 'app.worker.alive': true })
    }).pipe(
      Effect.provide([
        inMemoryFiles,
        reportingTo(() =>
          Effect.fail(new InfrastructureError({ service: 'WorkerReleases', cause: 'down' })),
        ),
      ]),
    ),
  )
})
