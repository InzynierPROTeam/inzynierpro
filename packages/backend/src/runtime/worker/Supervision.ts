import {
  Cause,
  Context,
  DateTime,
  Duration,
  Effect,
  Layer,
  Ref,
  Schedule,
  type Scope,
} from 'effect'
import { redactCause } from '~backend/runtime/observability/RedactedFailure.js'

const restartBaseDelay = Duration.seconds(1)
const restartMaxDelay = Duration.minutes(1)
const settledAfter = Duration.minutes(2)

export type Supervise = <A, E, R>(
  name: string,
  consumer: Effect.Effect<A, E, R>,
) => Effect.Effect<void, never, R | Scope.Scope>

export class Supervision extends Context.Service<
  Supervision,
  { readonly supervise: Supervise; readonly isHealthy: Effect.Effect<boolean> }
>()('api/runtime/worker/Supervision') {
  static readonly layer = Layer.effect(
    Supervision,
    Effect.gen(function* () {
      const lastFailure = yield* Ref.make(DateTime.makeUnsafe(0))

      const supervise: Supervise = (name, consumer) =>
        consumer.pipe(
          Effect.catchCauseIf(
            cause => !Cause.hasInterruptsOnly(cause),
            cause =>
              Effect.logError('Worker consumer failed and will restart', redactCause(cause)).pipe(
                Effect.annotateLogs('app.worker.consumer', name),
                Effect.andThen(Effect.flatMap(DateTime.now, now => Ref.set(lastFailure, now))),
                Effect.andThen(Effect.fail('restart' as const)),
              ),
          ),
          Effect.retry(
            Schedule.min([
              Schedule.exponential(restartBaseDelay),
              Schedule.spaced(restartMaxDelay),
            ]),
          ),
          Effect.forkScoped,
          Effect.asVoid,
        )

      const isHealthy = Effect.gen(function* () {
        const failedAt = yield* Ref.get(lastFailure)
        const sinceFailure = DateTime.distance(failedAt, yield* DateTime.now)

        return Duration.isGreaterThan(sinceFailure, settledAfter)
      })

      return Supervision.of({ supervise, isHealthy })
    }),
  )
}
