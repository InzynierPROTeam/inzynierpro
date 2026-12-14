import { Array as Arr, Duration, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'

import { toMaterialUpdatesWriteError } from '../application/errors.js'
import { MaterialUpdateRepository } from '../application/material-update.repository.js'
import { makeMaterialUpdateStatements } from './material-update.statements.postgres.js'

export const MaterialUpdateRepositoryLive = Layer.effect(
  MaterialUpdateRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeMaterialUpdateStatements(sql)

    return MaterialUpdateRepository.of({
      start: Effect.fn('MaterialUpdateRepository.start')(function* (pathId, runId, firstLookback) {
        const started = yield* statements.start({
          pathId,
          runId,
          lookbackSeconds: Duration.toSeconds(firstLookback),
        })

        return Option.map(started, row => ({
          id: row.id,
          window: { from: row.changesFrom, until: row.changesUntil },
        }))
      }, toMaterialUpdatesWriteError),
      recordChanges: Effect.fn('MaterialUpdateRepository.recordChanges')(function* (
        materialUpdateId,
        changes,
      ) {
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
      }, toMaterialUpdatesWriteError),
    })
  }),
)
