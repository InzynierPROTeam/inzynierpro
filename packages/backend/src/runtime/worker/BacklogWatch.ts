import { Context, DateTime, Deferred, Duration, Effect, Layer, Option, Ref, Schedule } from 'effect'
import type { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { makeJobBacklogRecorder } from '~backend/runtime/jobs/RecordJobBacklog.js'
import { redactCause } from '~backend/runtime/observability/RedactedFailure.js'

const readInterval = Duration.minutes(1)
const staleAfter = Duration.minutes(3)

export class BacklogWatch extends Context.Service<
  BacklogWatch,
  {
    readonly watch: Effect.Effect<void, never, JobBacklogReader>
    readonly firstRead: Effect.Effect<void>
    readonly isRecent: Effect.Effect<boolean>
  }
>()('api/runtime/worker/BacklogWatch') {
  static readonly layer = Layer.effect(
    BacklogWatch,
    Effect.gen(function* () {
      const record = yield* makeJobBacklogRecorder
      const lastRead = yield* Ref.make(Option.none<DateTime.Utc>())
      const hasRead = yield* Deferred.make<void>()

      const watch = record.pipe(
        Effect.andThen(Effect.flatMap(DateTime.now, now => Ref.set(lastRead, Option.some(now)))),
        Effect.andThen(Deferred.succeed(hasRead, undefined)),
        Effect.catchCause(cause =>
          Effect.logWarning('Could not read the background job backlog', redactCause(cause)),
        ),
        Effect.repeat(Schedule.spaced(readInterval)),
        Effect.asVoid,
      )

      const isRecent = Effect.gen(function* () {
        const now = yield* DateTime.now

        return Option.exists(yield* Ref.get(lastRead), read =>
          Duration.isLessThan(DateTime.distance(read, now), staleAfter),
        )
      })

      return BacklogWatch.of({ watch, firstRead: Deferred.await(hasRead), isRecent })
    }),
  )
}
