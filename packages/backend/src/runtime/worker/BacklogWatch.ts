import { Context, DateTime, Deferred, Duration, Effect, Layer, Option, Ref, Schedule } from 'effect'
import { ConsumedQueues } from '~backend/runtime/jobs/ConsumedQueues.js'
import { isAwaitingWorker, type JobBacklog } from '~backend/runtime/jobs/JobBacklogModel.js'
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
    readonly isHealthy: Effect.Effect<boolean>
  }
>()('backend/runtime/worker/BacklogWatch') {
  static readonly layer = Layer.effect(
    BacklogWatch,
    Effect.gen(function* () {
      const record = yield* makeJobBacklogRecorder
      const consumedQueues = yield* ConsumedQueues
      const lastRead = yield* Ref.make(Option.none<DateTime.Utc>())
      const hasRead = yield* Deferred.make<void>()
      const awaiting = yield* Ref.make<ReadonlySet<string>>(new Set())
      const isStalled = yield* Ref.make(false)

      const findStalledQueues = Effect.fnUntraced(function* (backlog: ReadonlyArray<JobBacklog>) {
        const consumed = yield* consumedQueues.names

        const current = new Set(
          backlog.flatMap(entry =>
            consumed.has(entry.queue) && isAwaitingWorker(entry) ? [entry.queue] : [],
          ),
        )

        const previous = yield* Ref.getAndSet(awaiting, current)
        const stalled = [...current].filter(queue => previous.has(queue))

        yield* Ref.set(isStalled, stalled.length > 0)

        yield* Effect.forEach(
          stalled,
          queue =>
            Effect.logError('Background jobs are ready and no worker takes them').pipe(
              Effect.annotateLogs('app.job.queue', queue),
            ),
          { discard: true },
        )
      })

      const watch = record.pipe(
        Effect.tap(findStalledQueues),
        Effect.andThen(Effect.flatMap(DateTime.now, now => Ref.set(lastRead, Option.some(now)))),
        Effect.andThen(Deferred.succeed(hasRead, undefined)),
        Effect.catchCause(cause =>
          Effect.logWarning('Could not read the background job backlog', redactCause(cause)),
        ),
        Effect.repeat(Schedule.spaced(readInterval)),
        Effect.asVoid,
      )

      const isHealthy = Effect.gen(function* () {
        const now = yield* DateTime.now

        const isRecent = Option.exists(yield* Ref.get(lastRead), read =>
          Duration.isLessThan(DateTime.distance(read, now), staleAfter),
        )

        return isRecent && !(yield* Ref.get(isStalled))
      })

      return BacklogWatch.of({ watch, firstRead: Deferred.await(hasRead), isHealthy })
    }),
  )
}
