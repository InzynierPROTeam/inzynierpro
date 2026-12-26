import { DateTime, Duration, Effect, FileSystem, Option, Schedule, Schema } from 'effect'
import { redactCause } from '~backend/runtime/observability/RedactedFailure.js'

import { heartbeatLifetime, WorkerReleases } from './WorkerReleases.js'

const heartbeatInterval = Duration.seconds(15)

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

    if (yield* isHealthy) {
      const writtenAt = yield* DateTime.now

      yield* fileSystem.writeFileString(
        file,
        yield* Schema.encodeEffect(Heartbeat)({ release, writtenAt }),
      )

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
    Effect.repeat(Schedule.spaced(heartbeatInterval)),
  )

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
