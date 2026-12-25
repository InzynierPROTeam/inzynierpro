import { Effect, Layer } from 'effect'
import { accountSessions } from '~backend/layers.js'
import { env } from '~backend/runtime/config/Environment.js'
import { TestDatabase } from '~backend/testing/TestDatabase.js'
import { TestRedis } from '~backend/testing/TestRedis.js'

export const workerSessions = Layer.unwrap(
  Effect.gen(function* () {
    const testDatabase = yield* TestDatabase
    const testRedis = yield* TestRedis
    const config = yield* env

    return accountSessions({ ...config, DATABASE_URL: testDatabase.url, REDIS_URL: testRedis.url })
  }),
)
