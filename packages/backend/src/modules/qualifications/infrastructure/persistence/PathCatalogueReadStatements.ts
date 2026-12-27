import { AssignmentCount } from '@inzpro/domain/modules/qualification-paths/catalogue'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { userQualificationPaths } from '~backend/database/tables/preparation.js'
import {
  qualificationKinds,
  qualificationPaths,
  qualificationScopes,
  specializations,
} from '~backend/database/tables/qualifications.js'
import * as Table from '~backend/runtime/database/Table.js'

const paths = qualificationPaths.as('p')

const specialized = specializations.as('s')

const kinds = qualificationKinds.as('k')

const scopes = qualificationScopes.as('c')

const assignments = userQualificationPaths.as('a')

const specialization = Table.select(
  specialized.pick('id', 'code', 'name', 'description', 'generalChamberId'),
)

const kind = Table.select(kinds.pick('id', 'code', 'name'))

const scope = Table.select(scopes.pick('id', 'code', 'name'))

const path = Table.select({
  ...paths.pick(
    'id',
    'name',
    'specializationId',
    'qualificationKindId',
    'qualificationScopeId',
    'published',
  ),
  assignmentCount: Table.expression(AssignmentCount)`
    (SELECT count(*)::int FROM ${assignments}
      WHERE ${assignments.qualificationPathId} = ${paths.id}
        AND ${assignments.archivedAt} IS NULL)`,
})

export const makePathCatalogueReadStatements = (sql: SqlClient.SqlClient) => ({
  findSpecializations: SqlSchema.findAll({
    Request: Schema.Void,
    Result: specialization.Result,
    execute: () => sql`
      SELECT ${specialization.columns}
      FROM ${specialized}
      ORDER BY ${specialized.code}
    `,
  }),
  findKinds: SqlSchema.findAll({
    Request: Schema.Void,
    Result: kind.Result,
    execute: () => sql`SELECT ${kind.columns} FROM ${kinds} ORDER BY ${kinds.code}`,
  }),
  findScopes: SqlSchema.findAll({
    Request: Schema.Void,
    Result: scope.Result,
    execute: () => sql`SELECT ${scope.columns} FROM ${scopes} ORDER BY ${scopes.code}`,
  }),
  findPaths: SqlSchema.findAll({
    Request: Schema.Void,
    Result: path.Result,
    execute: () => sql`
      SELECT ${path.columns}
      FROM ${paths}
      ORDER BY ${paths.name}
    `,
  }),
})
