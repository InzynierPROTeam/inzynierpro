import { DateTime, Duration, Effect, FileSystem, Option, Ref, Schedule, Schema } from 'effect'
import { redactCause } from '~backend/runtime/observability/RedactedFailure.js'

import { heartbeatLifetime, WorkerReleases } from './WorkerReleases.js'

const heartbeatInterval = Duration.seconds(15)
const releaseSettlePeriod = Duration.minutes(4)

const Heartbeat = Schema.fromJsonString(
  Schema.Struct({ release: Schema.String, writtenAt: Schema.DateTimeUtcFromString }),
)

export const writeHeartbeats = <Required>(
  file: string,
  release: string,
  isHealthy: Effect.Effect<boolean, never, Required>,
) =>
  Effect.gen(function* () {
    const fileSystem = yield* FileSystem.FileSystem
    const workerReleases = yield* WorkerReleases
    const healthySince = yield* Ref.make(Option.none<DateTime.Utc>())

    const beat = Effect.gen(function* () {
      if (!(yield* isHealthy)) {
        yield* Ref.set(healthySince, Option.none())

        return
      }

      const writtenAt = yield* DateTime.now

      const since = Option.getOrElse(yield* Ref.get(healthySince), () => writtenAt)

      yield* Ref.set(healthySince, Option.some(since))

      yield* fileSystem.writeFileString(
        file,
        yield* Schema.encodeEffect(Heartbeat)({ release, writtenAt }),
      )

      if (
        Duration.isGreaterThanOrEqualTo(DateTime.distance(since, writtenAt), releaseSettlePeriod)
      ) {
        yield* workerReleases
          .report(release)
          .pipe(
            Effect.catchCause(cause =>
              Effect.logWarning('Could not report the worker release', redactCause(cause)),
            ),
          )
      }
    }).pipe(
      Effect.catchCause(cause =>
        Effect.logWarning('Could not write the worker heartbeat', redactCause(cause)),
      ),
    )

    return yield* Effect.repeat(beat, Schedule.spaced(heartbeatInterval))
  })

export const readHeartbeat = Effect.fn('Worker.Heartbeat.readHeartbeat')(function* (file: string) {
  const fileSystem = yield* FileSystem.FileSystem

  const heartbeat = yield* fileSystem
    .readFileString(file)
    .pipe(Effect.flatMap(Schema.decodeEffect(Heartbeat)), Effect.option)

  if (Option.isNone(heartbeat)) {
    return { 'app.worker.alive': false }
  }

  const age = DateTime.distance(heartbeat.value.writtenAt, yield* DateTime.now)

  return {
    'app.worker.alive': Duration.isLessThan(age, heartbeatLifetime),
    'app.worker.release': heartbeat.value.release,
    'app.worker.heartbeat_age_seconds': Math.round(Duration.toSeconds(age)),
  }
})
