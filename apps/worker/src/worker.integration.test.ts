import { createConnection, createServer, type Server, type Socket } from 'node:net'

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
  Predicate,
  Redacted,
  References,
} from 'effect'
import { TestClock } from 'effect/testing'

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

const redisUrl = Effect.map(Config.Redacted('REDIS_URL'), url => new URL(Redacted.value(url)))

const workerAgainst = (url: URL, recorder: Logger.Logger<unknown, void>) =>
  Layer.build(Worker.layer).pipe(
    Effect.andThen(Effect.never),
    Effect.scoped,
    Effect.provideService(
      ConfigProvider.ConfigProvider,
      ConfigProvider.fromEnv({ env: { ...process.env, REDIS_URL: url.href } }),
    ),
    Effect.provide(Logger.layer([recorder])),
  )

const listen = (server: Server, port: number) =>
  Effect.callback<void>(resume => {
    server.listen(port, '127.0.0.1', () => resume(Effect.void))
  })

const stopListening = (server: Server) =>
  Effect.callback<void>(resume => {
    server.close(() => resume(Effect.void))
  })

const freePort = Effect.gen(function* () {
  const server = createServer()

  yield* listen(server, 0)
  const address = server.address()
  yield* stopListening(server)

  return Predicate.isObjectKeyword(address) && 'port' in address ? address.port : 0
})

const forwarding = (port: number, target: URL) =>
  Effect.acquireRelease(
    Effect.suspend(() => {
      const sockets: Array<Socket> = []

      const server = createServer(incoming => {
        const outgoing = createConnection(Number(target.port), target.hostname)

        sockets.push(incoming, outgoing)
        incoming.on('error', () => outgoing.destroy())
        outgoing.on('error', () => incoming.destroy())
        incoming.pipe(outgoing)
        outgoing.pipe(incoming)
      })

      return listen(server, port).pipe(Effect.as({ server, sockets }))
    }),
    ({ server, sockets }) =>
      Effect.suspend(() => {
        for (const socket of sockets) {
          socket.destroy()
        }

        return stopListening(server)
      }),
  )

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

      const url = yield* redisUrl

      change(url)

      const running = yield* workerAgainst(url, recorder).pipe(Effect.forkChild)

      const startedInTime = yield* Deferred.await(started).pipe(Effect.timeoutOption(startTimeout))
      const stopped = yield* Fiber.interrupt(running).pipe(Effect.timeoutOption(stopTimeout))

      expect(Option.isSome(startedInTime)).toBe(true)
      expect(Option.isSome(stopped)).toBe(true)
    }),
  )

  it.live('connects once Redis comes up after it has started without it', () =>
    Effect.gen(function* () {
      const started = yield* Deferred.make<void>()
      const connected = yield* Deferred.make<void>()

      const recorder = Logger.make(({ message }) => {
        const text = String(message)

        if (text === 'Worker started') {
          Deferred.doneUnsafe(started, Effect.void)
        }

        if (text === '[Redis]: Connection established.') {
          Deferred.doneUnsafe(connected, Effect.void)
        }
      })

      const target = yield* redisUrl
      const port = yield* freePort
      const url = new URL(target)

      url.hostname = '127.0.0.1'
      url.port = String(port)

      const running = yield* workerAgainst(url, recorder).pipe(Effect.forkChild)

      yield* Deferred.await(started).pipe(Effect.timeout(startTimeout))
      expect(yield* Deferred.isDone(connected)).toBe(false)

      yield* forwarding(port, target)
      yield* Deferred.await(connected).pipe(Effect.timeout(startTimeout))
      yield* Fiber.interrupt(running).pipe(Effect.timeout(stopTimeout))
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

      const url = yield* redisUrl

      closedPort(url)

      const starting = yield* workerAgainst(url, recorder).pipe(
        Effect.provide(TestClock.layer()),
        Effect.forkChild,
      )

      yield* Deferred.await(connecting)
      const stopped = yield* Fiber.interrupt(starting).pipe(Effect.timeoutOption(stopTimeout))

      expect(Option.isSome(stopped)).toBe(true)
      expect(messages).not.toContain('Worker started')
    }),
  )
})
