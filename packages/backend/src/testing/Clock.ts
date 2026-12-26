import { Clock, DateTime, Duration, Effect, Layer } from 'effect'

export const catalogueTestTime = DateTime.makeUnsafe('2026-11-13T12:00:00.000Z')

export const wallClock = (clock: Clock.Clock, now: () => DateTime.Utc): Clock.Clock => {
  const millis = () => DateTime.toEpochMillis(now())
  const nanos = () => Duration.toNanosUnsafe(Duration.millis(millis()))

  return {
    currentTimeMillisUnsafe: millis,
    currentTimeMillis: Effect.sync(millis),
    currentTimeNanosUnsafe: nanos,
    currentTimeNanos: Effect.sync(nanos),
    monotonicTimeNanosUnsafe: () => clock.monotonicTimeNanosUnsafe(),
    monotonicTimeNanos: clock.monotonicTimeNanos,
    sleep: clock.sleep.bind(clock),
  }
}

export const fixedWallClockLayer = (now: DateTime.Utc) =>
  Layer.effect(
    Clock.Clock,
    Effect.map(Clock.Clock, clock => wallClock(clock, () => now)),
  )
