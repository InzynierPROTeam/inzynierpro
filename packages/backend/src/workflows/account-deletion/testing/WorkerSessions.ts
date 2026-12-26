import { Effect, Layer, Option, Redacted } from 'effect'
import { accountSessions, workerRedis } from '~backend/layers.js'
import { env } from '~backend/runtime/config/Environment.js'
import { TestDatabase } from '~backend/testing/TestDatabase.js'
import { TestRedis } from '~backend/testing/TestRedis.js'

const sessionsAt = (redisUrl: Option.Option<Redacted.Redacted>) =>
  Layer.unwrap(
    Effect.gen(function* () {
      const testDatabase = yield* TestDatabase
      const testRedis = yield* TestRedis
      const config = yield* env

      return accountSessions({ ...config, DATABASE_URL: testDatabase.url }).pipe(
        Layer.provide(workerRedis({ REDIS_URL: Option.getOrElse(redisUrl, () => testRedis.url) })),
      )
    }),
  )

export const workerSessions = sessionsAt(Option.none())

export const sessionsWithoutRedis = sessionsAt(Option.some(Redacted.make('redis://127.0.0.1:1')))
