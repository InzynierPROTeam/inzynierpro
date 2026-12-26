import { describe, expect, it } from '@effect/vitest'
import { databaseLayerFromConfig, migrate } from '@inzpro/backend/database'
import {
  Config,
  ConfigProvider,
  Deferred,
  Effect,
  Fiber,
  Layer,
  Logger,
  Option,
  Redacted,
  References,
} from 'effect'

import * as Worker from './worker.js'

const scheduledOnStartUp = ['content-upload-purges', 'account-cleanup-recoveries']
const migrationConnections = 1
const startTimeout = '10 seconds'
const stopTimeout = '5 seconds'

const closedPort = (url: URL) => {
  url.port = '1'
}

const wrongPassword = (url: URL) => {
  url.password = 'wrong'
}

const migrateDatabase = migrate.pipe(Effect.provide(databaseLayerFromConfig(migrationConnections)))

describe('worker', () => {
  it.live('starts, completes the jobs it schedules and stops', () =>
    Effect.gen(function* () {
      const completed = yield* Deferred.make<void>()
      const messages: Array<string> = []
      const awaited = new Set<unknown>(scheduledOnStartUp)

      const recorder = Logger.make(({ message, fiber }) => {
        const text = String(message)
        const { 'app.job.queue': queue } = fiber.getRef(References.CurrentLogAnnotations)

        messages.push(text)

        if (text === 'Background job completed') {
          awaited.delete(queue)

          if (awaited.size === 0) {
            Deferred.doneUnsafe(completed, Effect.void)
          }
        }
      })

      const databaseUrl = yield* Config.Redacted('DATABASE_URL')

      expect(Redacted.value(databaseUrl)).toContain('_worker_app')

      yield* migrateDatabase
      yield* Layer.build(Worker.layer).pipe(
        Effect.andThen(Deferred.await(completed)),
        Effect.scoped,
        Effect.provide(Logger.layer([recorder])),
      )

      expect(messages).toContain('Worker started')
      expect(messages).toContain('Worker stopped')
      expect(messages).not.toContain('Worker consumer failed and will restart')
    }),
  )

  it.live.each([
    { redis: 'is unreachable', change: closedPort },
    { redis: 'refuses the password', change: wrongPassword },
  ])('starts its job consumers and stops while Redis $redis', ({ change }) =>
    Effect.gen(function* () {
      const started = yield* Deferred.make<void>()

      const recorder = Logger.make(({ message }) => {
        if (String(message) === 'Worker started') {
          Deferred.doneUnsafe(started, Effect.void)
        }
      })

      const url = new URL(Redacted.value(yield* Config.Redacted('REDIS_URL')))

      change(url)

      const running = yield* Layer.build(Worker.layer).pipe(
        Effect.andThen(Effect.never),
        Effect.scoped,
        Effect.provideService(
          ConfigProvider.ConfigProvider,
          ConfigProvider.fromEnv({ env: { ...process.env, REDIS_URL: url.href } }),
        ),
        Effect.provide(Logger.layer([recorder])),
        Effect.forkChild,
      )

      const startedInTime = yield* Deferred.await(started).pipe(Effect.timeoutOption(startTimeout))
      const stopped = yield* Fiber.interrupt(running).pipe(Effect.timeoutOption(stopTimeout))

      expect(Option.isSome(startedInTime)).toBe(true)
      expect(Option.isSome(stopped)).toBe(true)
    }),
  )

  it.live('stops while it is still waiting for Redis', () =>
    Effect.gen(function* () {
      const connecting = yield* Deferred.make<void>()
      const messages: Array<string> = []

      const recorder = Logger.make(({ message }) => {
        const text = String(message)

        messages.push(text)

        if (text.startsWith('[Redis]: Connection error.')) {
          Deferred.doneUnsafe(connecting, Effect.void)
        }
      })

      const url = new URL(Redacted.value(yield* Config.Redacted('REDIS_URL')))

      closedPort(url)

      const starting = yield* Layer.build(Worker.layer).pipe(
        Effect.scoped,
        Effect.provideService(
          ConfigProvider.ConfigProvider,
          ConfigProvider.fromEnv({ env: { ...process.env, REDIS_URL: url.href } }),
        ),
        Effect.provide(Logger.layer([recorder])),
        Effect.forkChild,
      )

      yield* Deferred.await(connecting)
      const stopped = yield* Fiber.interrupt(starting).pipe(Effect.timeoutOption(stopTimeout))

      expect(Option.isSome(stopped)).toBe(true)
      expect(messages).not.toContain('Worker started')
    }),
  )
})
