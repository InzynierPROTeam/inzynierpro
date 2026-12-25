import { Context, DateTime, Duration, Effect, Layer, Schedule, Schema } from 'effect'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'
import { redactCause } from '~backend/runtime/observability/RedactedFailure.js'

const makeRedactionPurgeQueue = makeJobQueue({
  name: 'redaction-purges',
  schema: Schema.Struct({}),
  maxAttempts: 10,
})

export class RedactionPurgeQueue extends Context.Service<
  RedactionPurgeQueue,
  Effect.Success<typeof makeRedactionPurgeQueue>
>()('backend/submissions/RedactionPurgeQueue') {}

export const layer = Layer.effect(RedactionPurgeQueue, makeRedactionPurgeQueue)

export const offerHourlyPurge = Effect.gen(function* () {
  const redactionPurgeQueue = yield* RedactionPurgeQueue
  const now = DateTime.toEpochMillis(yield* DateTime.now)
  const hour = Math.floor(now / Duration.toMillis(Duration.hours(1)))

  yield* redactionPurgeQueue.offer({}, { id: `redaction-purge-${hour}` })
})

export const schedulePurges = offerHourlyPurge.pipe(
  Effect.catchCause(cause =>
    Effect.logWarning('Could not schedule the redaction purge', redactCause(cause)),
  ),
  Effect.repeat(Schedule.spaced(Duration.hours(1))),
)
