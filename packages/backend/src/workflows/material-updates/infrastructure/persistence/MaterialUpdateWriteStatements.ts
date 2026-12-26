import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { PathScopeVersionId } from '@inzpro/domain/modules/learning-content/path-scope'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  materialUpdateOralQuestions,
  materialUpdateWrittenQuestions,
  materialUpdates,
} from '~backend/database/tables/material-updates.js'
import { advisoryLockKey } from '~backend/runtime/database/AdvisoryLock.js'
import * as Table from '~backend/runtime/database/Table.js'

import { MaterialUpdateRunId } from '../../domain/MaterialUpdate.js'

const previousUpdates = materialUpdates.as('pu')

const startedUpdate = Table.select(materialUpdates.pick('id', 'changesFrom', 'changesUntil'))

export const makeMaterialUpdateWriteStatements = (sql: SqlClient.SqlClient) => ({
  lockPath: SqlSchema.void({
    Request: QualificationPathId,
    execute: pathId => sql`
      SELECT pg_advisory_xact_lock(
        hashtextextended(${advisoryLockKey('material-update', pathId)}, 0)
      )
    `,
  }),
  start: SqlSchema.findOneOption({
    Request: Schema.Struct({
      pathId: QualificationPathId,
      runId: MaterialUpdateRunId,
      lookbackSeconds: Schema.Finite,
    }),
    Result: startedUpdate.Result,
    execute: ({ pathId, runId, lookbackSeconds }) => sql`
      INSERT INTO ${materialUpdates} (${Table.names(
        materialUpdates.qualificationPathId,
        materialUpdates.runId,
        materialUpdates.changesFrom,
        materialUpdates.changesUntil,
      )})
      SELECT ${pathId}, ${runId}, COALESCE(
        (
          SELECT MAX(${previousUpdates.changesUntil})
          FROM ${previousUpdates}
          WHERE ${previousUpdates.qualificationPathId} = ${pathId}
        ),
        CLOCK_TIMESTAMP() - MAKE_INTERVAL(secs => ${lookbackSeconds})
      ), CLOCK_TIMESTAMP()
      ON CONFLICT (${Table.names(materialUpdates.qualificationPathId, materialUpdates.runId)}) DO NOTHING
      RETURNING ${startedUpdate.columns}
    `,
  }),
  startScopeChange: SqlSchema.findOneOption({
    Request: Schema.Struct({
      pathId: QualificationPathId,
      versionId: PathScopeVersionId,
      at: DateTimeUtc,
    }),
    Result: startedUpdate.Result,
    execute: ({ pathId, versionId, at }) => sql`
      INSERT INTO ${materialUpdates} (${Table.names(
        materialUpdates.qualificationPathId,
        materialUpdates.runId,
        materialUpdates.changesFrom,
        materialUpdates.changesUntil,
      )})
      VALUES (${pathId}, ${versionId}, ${at}, ${at})
      ON CONFLICT (${Table.names(materialUpdates.qualificationPathId, materialUpdates.runId)}) DO NOTHING
      RETURNING ${startedUpdate.columns}
    `,
  }),
  addWrittenQuestions: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      materialUpdateWrittenQuestions.insertSchema('materialUpdateId', 'questionId', 'change'),
    ),
    execute: rows => sql`INSERT INTO ${materialUpdateWrittenQuestions} ${sql.insert(rows)}`,
  }),
  addOralQuestions: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      materialUpdateOralQuestions.insertSchema('materialUpdateId', 'questionId', 'change'),
    ),
    execute: rows => sql`INSERT INTO ${materialUpdateOralQuestions} ${sql.insert(rows)}`,
  }),
})
