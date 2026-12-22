import { Clock, Context, DateTime, Effect, Layer } from 'effect'

import { catalogueTestTime, wallClock } from './Clock.js'

export class BusinessClock extends Context.Service<
  BusinessClock,
  {
    readonly set: (now: DateTime.Utc) => Effect.Effect<void>
    readonly reset: Effect.Effect<void>
  }
>()('api/test/harness/BusinessClock') {
  static readonly layer = Layer.effectContext(
    Effect.gen(function* () {
      const clock = yield* Clock.Clock
      let current = catalogueTestTime

      const businessClock = BusinessClock.of({
        set: now =>
          Effect.sync(() => {
            current = now
          }),
        reset: Effect.sync(() => {
          current = catalogueTestTime
        }),
      })

      return Context.make(BusinessClock, businessClock).pipe(
        Context.add(
          Clock.Clock,
          wallClock(clock, () => current),
        ),
      )
    }),
  )
}
