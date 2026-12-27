import { ChamberWorkTargetType, WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { workChamberDataChecks, workTargets } from '~backend/database/tables/editorial-work.js'
import * as Table from '~backend/runtime/database/Table.js'

export const chamberDataSubject = {
  chamberType: Table.expression(ChamberWorkTargetType)`${workTargets.type}`,
  chamberId: workTargets.targetId,
  reason: workChamberDataChecks.reason,
  examSessionId: workChamberDataChecks.examSessionId,
}

const found = Table.select(chamberDataSubject)

export const makeChamberDataCheckReadStatements = (sql: SqlClient.SqlClient) => ({
  findCheck: SqlSchema.findOneOption({
    Request: WorkItemId,
    Result: found.Result,
    execute: itemId => sql`
      SELECT ${found.columns}
      FROM ${workChamberDataChecks}
      JOIN ${workTargets} ON ${workTargets.itemId} = ${workChamberDataChecks.itemId}
      WHERE ${workChamberDataChecks.itemId} = ${itemId}
    `,
  }),
})
