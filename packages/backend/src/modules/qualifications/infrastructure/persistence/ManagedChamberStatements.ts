import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  districtChambers,
  examSessions,
  generalChambers,
} from '~backend/database/tables/qualifications.js'
import * as Table from '~backend/runtime/database/Table.js'

const generalChamber = Table.select(generalChambers.pick('id', 'code', 'shortName'))

const districtChamber = Table.select(
  districtChambers.pick(
    'id',
    'generalChamberId',
    'code',
    'name',
    'shortName',
    'sortOrder',
    'published',
    'sourceUrl',
    'checkedAt',
  ),
)

const session = Table.select(
  examSessions.pick(
    'id',
    'generalChamberId',
    'name',
    'writtenAt',
    'isConfirmed',
    'oralPlanningAt',
    'selectionClosesAt',
    'published',
    'sourceUrl',
    'checkedAt',
  ),
)

export const makeManagedChamberStatements = (sql: SqlClient.SqlClient) => ({
  generalChambers: SqlSchema.findAll({
    Request: Schema.Void,
    Result: generalChamber.Result,
    execute: () => sql`
      SELECT ${generalChamber.columns}
      FROM ${generalChambers}
      ORDER BY ${generalChambers.shortName} DESC
    `,
  }),
  districtChambers: SqlSchema.findAll({
    Request: Schema.Void,
    Result: districtChamber.Result,
    execute: () => sql`
      SELECT ${districtChamber.columns}
      FROM ${districtChambers}
      ORDER BY ${districtChambers.generalChamberId}, ${districtChambers.sortOrder}
    `,
  }),
  sessions: SqlSchema.findAll({
    Request: Schema.Void,
    Result: session.Result,
    execute: () => sql`
      SELECT ${session.columns}
      FROM ${examSessions}
      ORDER BY ${examSessions.writtenAt} DESC, ${examSessions.id}
    `,
  }),
})
