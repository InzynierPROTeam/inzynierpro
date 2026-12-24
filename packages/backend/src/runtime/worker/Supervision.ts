import {
  Cause,
  Context,
  DateTime,
  Duration,
  Effect,
  Layer,
  Ref,
  Schedule,
  Schema,
  type Scope,
} from 'effect'
import { redactCause } from '~backend/runtime/observability/RedactedFailure.js'

const restartBaseDelay = Duration.seconds(1)
const restartMaxDelay = Duration.minutes(1)
const settledAfter = Duration.minutes(5)
const crashLoopFailures = 3

type Streak = { readonly failures: number; readonly lastFailure: DateTime.Utc }

class ConsumerStopped extends Schema.TaggedError<
  ConsumerStopped,
  { readonly brand: unique symbol }
>()('ConsumerStopped', {}) {}

const restartDelay = (failures: number) =>
  Duration.min(Duration.times(restartBaseDelay, 2 ** (failures - 1)), restartMaxDelay)

export type Supervise = <A, E, R>(
  name: string,
  consumer: Effect.Effect<A, E, R>,
) => Effect.Effect<void, never, R | Scope.Scope>

export class Supervision extends Context.Service<
  Supervision,
  { readonly supervise: Supervise; readonly isHealthy: Effect.Effect<boolean> }
>()('backend/runtime/worker/Supervision') {
  static readonly layer = Layer.effect(
    Supervision,
    Effect.gen(function* () {
      const streaks = yield* Ref.make<ReadonlyMap<string, Streak>>(new Map())

      const isRecent = ({ lastFailure }: Streak, now: DateTime.Utc) =>
        Duration.isLessThan(DateTime.distance(lastFailure, now), settledAfter)

      const recordFailure = (name: string) =>
        Effect.flatMap(DateTime.now, now =>
          Ref.modify(streaks, current => {
            const streak = current.get(name)

            const failures = streak !== undefined && isRecent(streak, now) ? streak.failures + 1 : 1

            return [failures, new Map([...current, [name, { failures, lastFailure: now }]])]
          }),
        )

      const supervise: Supervise = (name, consumer) =>
        consumer.pipe(
          Effect.catchCauseIf(
            cause => !Cause.hasInterruptsOnly(cause),
            cause =>
              Effect.logError('Worker consumer failed and will restart', redactCause(cause)).pipe(
                Effect.annotateLogs('app.worker.consumer', name),
                Effect.andThen(recordFailure(name)),
                Effect.flatMap(failures => Effect.sleep(restartDelay(failures))),
                Effect.andThen(Effect.fail(new ConsumerStopped())),
              ),
          ),
          Effect.retry(Schedule.forever),
          Effect.forkScoped,
          Effect.asVoid,
        )

      const isHealthy = Effect.gen(function* () {
        const current = yield* Ref.get(streaks)
        const now = yield* DateTime.now

        return ![...current.values()].some(
          streak => streak.failures >= crashLoopFailures && isRecent(streak, now),
        )
      })

      return Supervision.of({ supervise, isHealthy })
    }),
  )
}
