import { CommandTimeout, layer as redisLayer, Redis } from '@inzpro/redis'
import { Config, Context, Duration, Effect, Layer, Redacted } from 'effect'

// EXTERNAL: a loaded test machine can take longer than the production command timeout to answer.
export const patientRedisCommands = Layer.succeed(CommandTimeout, Duration.seconds(10))

const flushDatabaseOfWorker = (url: Redacted.Redacted) =>
  Effect.flatMap(Redis, redis => Effect.tryPromise(() => redis.flushDb())).pipe(
    Effect.provide(redisLayer({ url })),
    Effect.scoped,
  )

export class TestRedis extends Context.Service<TestRedis, { readonly url: Redacted.Redacted }>()(
  'backend/testing/TestRedis',
) {
  static readonly layer = Layer.effect(
    TestRedis,
    Effect.gen(function* () {
      const url = new URL(Redacted.value(yield* Config.Redacted('REDIS_URL')))

      url.pathname = `/${yield* Config.String('VITEST_POOL_ID')}`

      const isolated = Redacted.make(url.href)

      yield* flushDatabaseOfWorker(isolated)

      return TestRedis.of({ url: isolated })
    }),
  )
}
