import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, Effect, Option } from 'effect'
import { QualificationPaths } from '~backend/modules/qualifications/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { MaterialUpdateRunId } from '../domain/MaterialUpdate.js'
import { collectPathUpdate } from './PathMaterialUpdate.js'

const pathBatchSize = 100

export const execute = Effect.fn('MaterialUpdates.RunMaterialUpdatesCommand.execute')(function* (
  runId: MaterialUpdateRunId,
) {
  const transaction = yield* Transaction
  const qualificationPaths = yield* QualificationPaths

  let after = Option.none<QualificationPathId>()
  let pathCount = 0

  do {
    const pathIds = yield* qualificationPaths.page(after, pathBatchSize)

    yield* Effect.forEach(pathIds, pathId => transaction.run(collectPathUpdate(pathId, runId)))

    pathCount = pathIds.length
    after = Arr.last(pathIds)
  } while (pathCount === pathBatchSize)
})
