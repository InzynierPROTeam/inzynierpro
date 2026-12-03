import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import {
  MaterialUpdateId,
  type QuestionChange,
} from '@inzpro/domain/modules/material-updates/material-update'
import { Array as Arr, Duration, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'

import { MaterialUpdatesWriteError } from '../application/errors.js'
import { MaterialUpdateRepository } from '../application/material-update.repository.js'

type ChangedQuestionInsert = {
  readonly materialUpdateId: MaterialUpdateId
  readonly questionId: string
  readonly change: QuestionChange
}

const StartedRow = Schema.Struct({
  id: MaterialUpdateId,
  changesFrom: DateTimeUtc,
  changesUntil: DateTimeUtc,
})

export const MaterialUpdateRepositoryLive = Layer.effect(
  MaterialUpdateRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    return MaterialUpdateRepository.of({
      start: Effect.fn('MaterialUpdateRepository.start')(
        function* (pathId, runId, firstLookback) {
          const lookbackSeconds = Duration.toSeconds(firstLookback)

          const rows =
            yield* sql`INSERT INTO material_updates (qualification_path_id,run_id,changes_from,changes_until)
 SELECT ${pathId},${runId},coalesce((SELECT max(changes_until) FROM material_updates WHERE qualification_path_id=${pathId}),clock_timestamp()-make_interval(secs => ${lookbackSeconds})),clock_timestamp()
 ON CONFLICT (qualification_path_id,run_id) DO NOTHING
 RETURNING id,changes_from,changes_until`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(StartedRow))),
            )

          return Option.map(Arr.head(rows), row => ({
            id: row.id,
            window: { from: row.changesFrom, until: row.changesUntil },
          }))
        },
        Effect.mapError(cause => new MaterialUpdatesWriteError({ cause })),
      ),
      recordChanges: Effect.fn('MaterialUpdateRepository.recordChanges')(
        function* (materialUpdateId, changes) {
          const written: ReadonlyArray<ChangedQuestionInsert> = changes.written.map(
            ({ questionId, change }) => ({
              materialUpdateId,
              questionId,
              change,
            }),
          )

          const oral: ReadonlyArray<ChangedQuestionInsert> = changes.oral.map(
            ({ questionId, change }) => ({
              materialUpdateId,
              questionId,
              change,
            }),
          )

          if (Arr.isReadonlyArrayNonEmpty(written)) {
            yield* sql`INSERT INTO material_update_written_questions ${sql.insert(written)}`
          }

          if (Arr.isReadonlyArrayNonEmpty(oral)) {
            yield* sql`INSERT INTO material_update_oral_questions ${sql.insert(oral)}`
          }
        },
        Effect.mapError(cause => new MaterialUpdatesWriteError({ cause })),
      ),
    })
  }),
)
