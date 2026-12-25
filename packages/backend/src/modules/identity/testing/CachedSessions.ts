import type { UserId } from '@inzpro/domain/modules/identity/user'
import { layer as redisLayer, Redis } from '@inzpro/redis'
import { DateTime, Duration, Effect, Schema } from 'effect'
import { TestRedis } from '~backend/testing/TestRedis.js'

export const renewalWindow = Duration.days(1)

const sessionLifetime = Duration.days(7)

const References = Schema.fromJsonString(Schema.Array(Schema.Struct({ token: Schema.String })))

const CachedSession = Schema.fromJsonString(
  Schema.Struct({
    session: Schema.StructWithRest(Schema.Struct({ expiresAt: Schema.DateTimeUtcFromString }), [
      Schema.Record(Schema.String, Schema.Unknown),
    ]),
    user: Schema.Unknown,
  }),
)

const onTestRedis = <A, E>(operation: Effect.Effect<A, E, Redis>) =>
  Effect.flatMap(TestRedis, ({ url }) => operation.pipe(Effect.provide(redisLayer({ url }))))

export const makeSessionDueForRenewal = (userId: UserId) =>
  onTestRedis(
    Effect.gen(function* () {
      const redis = yield* Redis
      const list = yield* Effect.promise(() => redis.get(`active-sessions-${userId}`))
      const [reference] = yield* Schema.decodeUnknownEffect(References)(list)
      const token = reference!.token
      const value = yield* Effect.promise(() => redis.get(token))
      const cached = yield* Schema.decodeUnknownEffect(CachedSession)(value)

      // EXTERNAL: Better Auth reads the wall clock, not the business clock of the tests.
      const expiresAt = cached.session.expiresAt.pipe(
        DateTime.subtractDuration(sessionLifetime),
        DateTime.addDuration(renewalWindow),
      )

      const due = yield* Schema.encodeEffect(CachedSession)({
        ...cached,
        session: { ...cached.session, expiresAt },
      })

      yield* Effect.promise(() =>
        redis.set(token, due, {
          expiration: { type: 'EX', value: Duration.toSeconds(renewalWindow) },
        }),
      )

      return token
    }),
  )

export const cachedSecondsLeft = (token: string) =>
  onTestRedis(Effect.flatMap(Redis, redis => Effect.promise(() => redis.ttl(token))))
