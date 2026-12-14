import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { formatWarsawIsoDate, warsawStartOfDay } from '@inzpro/utils/date'
import { Array as Arr, Context, DateTime, Duration, Effect, Layer, Option, Schedule } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { makeJobQueue } from '~api/lib/job-queue.js'
import { QualificationPathsReader } from '~api/modules/qualification-paths/application/qualification-paths.reader.js'

import {
  MaterialUpdateRunId,
  MaterialUpdateRunJob,
  materialUpdateRunTime,
} from '../domain/material-update.model.js'
import { collectMaterialUpdate } from './collect-material-update.command.js'

const makeMaterialUpdateRunQueue = makeJobQueue({
  name: 'material-update-runs',
  schema: MaterialUpdateRunJob,
  maxAttempts: 10,
})

export class MaterialUpdateRunQueue extends Context.Service<
  MaterialUpdateRunQueue,
  Effect.Success<typeof makeMaterialUpdateRunQueue>
>()('api/modules/material-updates/MaterialUpdateRunQueue') {}

export const MaterialUpdateRunQueueLive = Layer.effect(
  MaterialUpdateRunQueue,
  makeMaterialUpdateRunQueue,
)

const pathBatchSize = 100

export const runMaterialUpdates = Effect.fn('MaterialUpdates.runMaterialUpdates')(function* ({
  runId,
}: MaterialUpdateRunJob) {
  const qualificationPathsReader = yield* QualificationPathsReader

  let after = Option.none<QualificationPathId>()
  let pathCount = 0

  do {
    const pathIds = yield* qualificationPathsReader.pathIds(after, pathBatchSize)

    yield* Effect.forEach(pathIds, pathId => collectMaterialUpdate(pathId, runId))

    pathCount = pathIds.length
    after = Arr.last(pathIds)
  } while (pathCount === pathBatchSize)
})

const offerTodaysMaterialUpdateRun = Effect.gen(function* () {
  const materialUpdateRunQueue = yield* MaterialUpdateRunQueue
  const now = yield* DateTime.now
  const runAt = DateTime.addDuration(warsawStartOfDay(now), materialUpdateRunTime)
  const secureRandom = yield* SecureRandom.SecureRandom
  const runId = MaterialUpdateRunId.make(yield* secureRandom.uuidV7())

  yield* materialUpdateRunQueue.offer(
    { runId },
    {
      id: `material-update-run-${formatWarsawIsoDate(now)}`,
      delay: Duration.max(DateTime.distance(now, runAt), Duration.zero),
    },
  )
})

export const scheduleMaterialUpdateRuns = offerTodaysMaterialUpdateRun.pipe(
  Effect.catchCause(cause =>
    Effect.logWarning('Could not schedule the material update run', cause),
  ),
  Effect.repeat(Schedule.spaced(Duration.hours(1))),
)

export const processMaterialUpdateRuns = Effect.gen(function* () {
  const materialUpdateRunQueue = yield* MaterialUpdateRunQueue

  return yield* materialUpdateRunQueue.process(runMaterialUpdates)
})
