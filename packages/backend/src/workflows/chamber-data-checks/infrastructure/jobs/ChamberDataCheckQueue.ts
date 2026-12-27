import { formatWarsawIsoDate } from '@inzpro/utils/date'
import { Context, DateTime, Duration, Effect, Layer, Schedule, Schema } from 'effect'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'
import { redactCause } from '~backend/runtime/observability/RedactedFailure.js'

const makeChamberDataCheckQueue = makeJobQueue({
  name: 'chamber-data-checks',
  schema: Schema.Struct({}),
  maxAttempts: 10,
})

export class ChamberDataCheckQueue extends Context.Service<
  ChamberDataCheckQueue,
  Effect.Success<typeof makeChamberDataCheckQueue>
>()('backend/chamber-data-checks/ChamberDataCheckQueue') {}

export const layer = Layer.effect(ChamberDataCheckQueue, makeChamberDataCheckQueue)

export const offerTodaysCheck = Effect.gen(function* () {
  const chamberDataCheckQueue = yield* ChamberDataCheckQueue
  const now = yield* DateTime.now

  yield* chamberDataCheckQueue.offer({}, { id: `chamber-data-check-${formatWarsawIsoDate(now)}` })
})

export const scheduleChecks = offerTodaysCheck.pipe(
  Effect.catchCause(cause =>
    Effect.logWarning('Could not schedule the chamber data check', redactCause(cause)),
  ),
  Effect.repeat(Schedule.spaced(Duration.hours(1))),
)
