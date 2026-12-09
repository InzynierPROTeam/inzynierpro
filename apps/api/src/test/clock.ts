import { RateLimiter, layer as RateLimiterLayer } from '@inzpro/redis/rate-limiter'
import { Clock, DateTime, Duration, Effect, Layer } from 'effect'

export const catalogueTestTime = DateTime.makeUnsafe('2026-11-13T12:00:00.000Z')

export const fixedWallClockLayer = (now: DateTime.Utc) =>
  Layer.effect(
    Clock.Clock,
    Effect.gen(function* () {
      const live = yield* Clock.Clock
      const millis = DateTime.toEpochMillis(now)
      const nanos = Duration.toNanosUnsafe(Duration.millis(millis))

      return {
        currentTimeMillisUnsafe: () => millis,
        currentTimeMillis: Effect.succeed(millis),
        currentTimeNanosUnsafe: () => nanos,
        currentTimeNanos: Effect.succeed(nanos),
        monotonicTimeNanosUnsafe: () => live.monotonicTimeNanosUnsafe(),
        monotonicTimeNanos: live.monotonicTimeNanos,
        sleep: (duration: Duration.Duration) => live.sleep(duration),
      }
    }),
  )

export const liveTimeRateLimiterLayer = (liveClock: Clock.Clock) =>
  Layer.effect(
    RateLimiter,
    Effect.map(RateLimiter, limiter =>
      RateLimiter.of({
        consume: options =>
          limiter.consume(options).pipe(Effect.provideService(Clock.Clock, liveClock)),
      }),
    ),
  ).pipe(Layer.provide(RateLimiterLayer))
