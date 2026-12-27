import { Array as Arr, Duration, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { MaterialUpdateRepository } from '../../application/ports/MaterialUpdateRepository.js'
import { makeMaterialUpdateWriteStatements } from './MaterialUpdateWriteStatements.js'

export const layer = Layer.effect(
  MaterialUpdateRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeMaterialUpdateWriteStatements(sql)

    return MaterialUpdateRepository.of({
      start: Effect.fn('MaterialUpdates.SqlMaterialUpdateRepository.start')(function* (
        pathId,
        runId,
        firstLookback,
      ) {
        yield* statements.lockPath(pathId)

        const started = yield* statements.start({
          pathId,
          runId,
          lookbackSeconds: Duration.toSeconds(firstLookback),
        })

        return Option.map(started, row => ({
          id: row.id,
          window: { from: row.changesFrom, until: row.changesUntil },
        }))
      }, InfrastructureError.wrap('MaterialUpdateRepository')),
      startScopeChange: Effect.fn('MaterialUpdates.SqlMaterialUpdateRepository.startScopeChange')(
        function* (pathId, versionId, at) {
          const started = yield* statements.startScopeChange({ pathId, versionId, at })

          return Option.map(started, row => row.id)
        },
        InfrastructureError.wrap('MaterialUpdateRepository'),
      ),
      recordChanges: Effect.fn('MaterialUpdates.SqlMaterialUpdateRepository.recordChanges')(
        function* (materialUpdateId, changes) {
          const written = changes.written.map(({ questionId, change }) => ({
            materialUpdateId,
            questionId,
            change,
          }))

          const oral = changes.oral.map(({ questionId, change }) => ({
            materialUpdateId,
            questionId,
            change,
          }))

          if (Arr.isArrayNonEmpty(written)) {
            yield* statements.addWrittenQuestions(written)
          }

          if (Arr.isArrayNonEmpty(oral)) {
            yield* statements.addOralQuestions(oral)
          }
        },
        InfrastructureError.wrap('MaterialUpdateRepository'),
      ),
    })
  }),
)
