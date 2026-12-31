import { Context, DateTime, Duration, Effect, Layer, Schedule, Schema } from 'effect'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'
import { redactCause } from '~backend/runtime/observability/RedactedFailure.js'

const makeCandidateExpiryQueue = makeJobQueue({
  name: 'candidate-expiries',
  schema: Schema.Struct({}),
  maxAttempts: 10,
})

export class CandidateExpiryQueue extends Context.Service<
  CandidateExpiryQueue,
  Effect.Success<typeof makeCandidateExpiryQueue>
>()('backend/editorial-work/CandidateExpiryQueue') {}

export const layer = Layer.effect(CandidateExpiryQueue, makeCandidateExpiryQueue)

export const offerHourlyExpiry = Effect.gen(function* () {
  const candidateExpiryQueue = yield* CandidateExpiryQueue
  const now = DateTime.toEpochMillis(yield* DateTime.now)
  const hour = Math.floor(now / Duration.toMillis(Duration.hours(1)))

  yield* candidateExpiryQueue.offer({}, { id: `candidate-expiry-${hour}` })
})

export const scheduleExpiries = offerHourlyExpiry.pipe(
  Effect.catchCause(cause =>
    Effect.logWarning('Could not schedule the candidate expiry', redactCause(cause)),
  ),
  Effect.repeat(Schedule.spaced(Duration.hours(1))),
)
