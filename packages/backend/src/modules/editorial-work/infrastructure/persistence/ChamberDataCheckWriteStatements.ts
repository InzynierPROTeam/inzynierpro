import { workStatusInProgress, workStatusOpen } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  workChamberDataChecks,
  workItems,
  workTargets,
} from '~backend/database/tables/editorial-work.js'
import { advisoryLockKey } from '~backend/runtime/database/AdvisoryLock.js'
import * as Table from '~backend/runtime/database/Table.js'

import { chamberDataSubject } from './ChamberDataCheckReadStatements.js'

const open = Table.select({ itemId: workChamberDataChecks.itemId, ...chamberDataSubject })

export const makeChamberDataCheckWriteStatements = (sql: SqlClient.SqlClient) => ({
  lockChecks: SqlSchema.void({
    Request: Schema.Void,
    execute: () => sql`
      SELECT pg_advisory_xact_lock(hashtextextended(${advisoryLockKey('chamber-data-checks')}, 0))
    `,
  }),
  findOpen: SqlSchema.findAll({
    Request: Schema.Void,
    Result: open.Result,
    execute: () => sql`
      SELECT ${open.columns}
      FROM ${workChamberDataChecks}
      JOIN ${workItems} ON ${workItems.id} = ${workChamberDataChecks.itemId}
      JOIN ${workTargets} ON ${workTargets.itemId} = ${workChamberDataChecks.itemId}
      WHERE ${workItems.status} IN ${sql.in([workStatusOpen, workStatusInProgress])}
      ORDER BY ${workChamberDataChecks.itemId}
    `,
  }),
  addCheck: SqlSchema.void({
    Request: workChamberDataChecks.insertSchema('itemId', 'reason', 'examSessionId'),
    execute: values => sql`INSERT INTO ${workChamberDataChecks} ${sql.insert(values)}`,
  }),
})
