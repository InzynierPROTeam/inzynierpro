import { layer as redisLayer, Redis } from '@inzpro/redis'
import { Config, Context, Effect, Layer, Redacted } from 'effect'

const flushDatabaseOfWorker = (url: Redacted.Redacted) =>
  Effect.flatMap(Redis, redis => Effect.tryPromise(() => redis.flushDb())).pipe(
    Effect.provide(redisLayer({ url })),
    Effect.scoped,
  )

export class TestRedis extends Context.Service<TestRedis, { readonly url: Redacted.Redacted }>()(
  'api/test/harness/TestRedis',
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
