import { formatWarsawIsoDate } from '@inzpro/utils/date'
import { Context, DateTime, Duration, Effect, Layer, Schedule } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'
import { redactCause } from '~backend/runtime/observability/RedactedFailure.js'

import { MaterialUpdateRunId, MaterialUpdateRunJob } from '../../domain/MaterialUpdate.js'
import * as MaterialUpdatePolicy from '../../domain/MaterialUpdatePolicy.js'

const makeMaterialUpdateRunQueue = makeJobQueue({
  name: 'material-update-runs',
  schema: MaterialUpdateRunJob,
  maxAttempts: 10,
})

export class MaterialUpdateRunQueue extends Context.Service<
  MaterialUpdateRunQueue,
  Effect.Success<typeof makeMaterialUpdateRunQueue>
>()('backend/material-updates/MaterialUpdateRunQueue') {}

export const layer = Layer.effect(MaterialUpdateRunQueue, makeMaterialUpdateRunQueue)

export const offerTodaysRun = Effect.gen(function* () {
  const materialUpdateRunQueue = yield* MaterialUpdateRunQueue
  const secureRandom = yield* SecureRandom.SecureRandom
  const now = yield* DateTime.now
  const runAt = MaterialUpdatePolicy.materialUpdateRunAt(now)
  const runId = MaterialUpdateRunId.make(yield* secureRandom.uuidV7())

  yield* materialUpdateRunQueue.offer(
    { runId },
    {
      id: `material-update-run-${formatWarsawIsoDate(now)}`,
      delay: Duration.max(DateTime.distance(now, runAt), Duration.zero),
    },
  )
})

export const scheduleRuns = offerTodaysRun.pipe(
  Effect.catchCause(cause =>
    Effect.logWarning('Could not schedule the material update run', redactCause(cause)),
  ),
  Effect.repeat(Schedule.spaced(Duration.hours(1))),
)
