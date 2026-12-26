import { describe, expect, it } from '@effect/vitest'
import { Effect, FileSystem, Layer, PlatformError, Ref } from 'effect'
import { TestClock } from 'effect/testing'

import { readHeartbeat, writeHeartbeats } from './Heartbeat.js'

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
    }).pipe(Effect.provide(inMemoryFiles)),
  )
})
