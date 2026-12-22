import { describe, expect, it } from '@effect/vitest'
import { Effect, FileSystem, Layer, PlatformError, Ref } from 'effect'
import { PersistedQueue } from 'effect/persistence'
import { TestClock } from 'effect/testing'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'

import { readHeartbeat } from './Heartbeat.js'
import * as WorkerApplication from './WorkerApplication.js'

const heartbeatFile = '/heartbeat.json'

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

describe('worker health', () => {
  it.effect('stops the heartbeat while the job backlog cannot be read', () =>
    Effect.gen(function* () {
      const reachable = yield* Ref.make(true)

      const backlog = Effect.flatMap(Ref.get(reachable), isReachable =>
        isReachable
          ? Effect.succeed([])
          : Effect.fail(new InfrastructureError({ service: 'JobBacklogReader', cause: 'down' })),
      )

      const reader = Layer.succeed(JobBacklogReader, {
        isPending: () => Effect.succeed(false),
        backlog,
        failedJobs: Effect.succeed([]),
        recentFailures: Effect.succeed([]),
      })

      const worker = WorkerApplication.layer(() => Effect.void, {
        heartbeatFile,
        release: 'release',
      }).pipe(Layer.provide([reader, PersistedQueue.layerStoreMemory]))

      yield* Effect.gen(function* () {
        const alive = Effect.map(
          readHeartbeat(heartbeatFile),
          heartbeat => heartbeat['app.worker.alive'],
        )

        yield* TestClock.adjust('5 minutes')

        expect(yield* alive).toBe(true)

        yield* Ref.set(reachable, false)
        yield* TestClock.adjust('5 minutes')

        expect(yield* alive).toBe(false)

        yield* Ref.set(reachable, true)
        yield* TestClock.adjust('2 minutes')

        expect(yield* alive).toBe(true)
      }).pipe(Effect.provide(worker))
    }).pipe(Effect.provide(inMemoryFiles)),
  )
})
