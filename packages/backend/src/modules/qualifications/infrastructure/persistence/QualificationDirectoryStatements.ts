import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  examSessions,
  generalChambers,
  qualificationKinds,
  qualificationPaths,
  qualificationScopes,
  specializations,
} from '~backend/database/tables/qualifications.js'
import * as Table from '~backend/runtime/database/Table.js'

const chambers = generalChambers.as('g')

const sessions = examSessions.as('e')

const paths = qualificationPaths.as('p')

const specialized = specializations.as('s')

const kinds = qualificationKinds.as('k')

const scopes = qualificationScopes.as('c')

const chamber = Table.select(chambers.pick('id', 'code', 'shortName'))

const session = Table.select(sessions.pick('id', 'generalChamberId', 'name', 'writtenAt'))

const path = Table.select({
  ...paths.pick('id', 'name'),
  generalChamberId: specialized.generalChamberId,
  specializationCode: specialized.code,
  specializationName: specialized.name,
  specializationDescription: specialized.description,
  kindCode: kinds.code,
  kindName: kinds.name,
  scopeCode: scopes.code,
  scopeName: scopes.name,
})

export const makeQualificationDirectoryStatements = (sql: SqlClient.SqlClient) => ({
  findChambers: SqlSchema.findAll({
    Request: Schema.Void,
    Result: chamber.Result,
    execute: () => sql`
      SELECT ${chamber.columns}
      FROM ${chambers}
      ORDER BY ${chambers.shortName} DESC
    `,
  }),
  findSessions: SqlSchema.findAll({
    Request: Schema.Void,
    Result: session.Result,
    execute: () => sql`
      SELECT ${session.columns}
      FROM ${sessions}
      ORDER BY ${sessions.writtenAt} DESC, ${sessions.id}
    `,
  }),
  findPaths: SqlSchema.findAll({
    Request: Schema.Void,
    Result: path.Result,
    execute: () => sql`
      SELECT ${path.columns}
      FROM ${paths}
      JOIN ${specialized} ON ${specialized.id} = ${paths.specializationId}
      JOIN ${kinds} ON ${kinds.id} = ${paths.qualificationKindId}
      JOIN ${scopes} ON ${scopes.id} = ${paths.qualificationScopeId}
      ORDER BY ${specialized.code}, ${kinds.code}, ${scopes.code}
    `,
  }),
})
