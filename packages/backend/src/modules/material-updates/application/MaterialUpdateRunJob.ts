import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { formatWarsawIsoDate, warsawStartOfDay } from '@inzpro/utils/date'
import { Array as Arr, DateTime, Duration, Effect, Option, Schedule } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { QualificationPathsReader } from '~backend/modules/qualification-paths/application/QualificationPathsReader.js'
import { redactCause } from '~backend/runtime/observability/RedactedFailure.js'

import {
  MaterialUpdateRunId,
  MaterialUpdateRunJob,
  materialUpdateRunTime,
} from '../domain/MaterialUpdateModel.js'
import { collectMaterialUpdate } from './CollectMaterialUpdateCommand.js'
import { MaterialUpdateRunQueue } from './MaterialUpdateRunQueue.js'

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
    Effect.logWarning('Could not schedule the material update run', redactCause(cause)),
  ),
  Effect.repeat(Schedule.spaced(Duration.hours(1))),
)

export const processMaterialUpdateRuns = Effect.gen(function* () {
  const materialUpdateRunQueue = yield* MaterialUpdateRunQueue

  return yield* materialUpdateRunQueue.process(runMaterialUpdates)
})
