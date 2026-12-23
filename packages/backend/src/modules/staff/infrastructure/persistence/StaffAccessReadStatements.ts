import { adminRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { users } from '~backend/database/tables/identity.js'
import { staffPermissions } from '~backend/database/tables/staff.js'

const accounts = users.as('u')

const grants = staffPermissions.as('p')

const accessRow = Table.select({
  ...accounts.pick('role'),
  permission: Table.nullable(grants.permission),
})

const accountId = Table.select(users.pick('id'))

const existingRow = Schema.Struct({})

export const makeStaffAccessReadStatements = (sql: SqlClient.SqlClient) => ({
  findAccess: SqlSchema.findAll({
    Request: UserId,
    Result: accessRow.Result,
    execute: userId => sql`
      SELECT ${accessRow.columns}
      FROM ${accounts}
      LEFT JOIN ${grants} ON ${grants.userId} = ${accounts.id}
      WHERE ${accounts.id} = ${userId}
        AND ${accounts.deletionRequestedAt} IS NULL
      ORDER BY ${grants.permission}
    `,
  }),
  findAccountIdByEmail: SqlSchema.findOneOption({
    Request: Schema.String,
    Result: accountId.Result,
    execute: email => sql`
      SELECT ${accountId.columns}
      FROM ${users}
      WHERE ${users.email} = ${email}
        AND ${users.deletionRequestedAt} IS NULL
      LIMIT 1
    `,
  }),
  findAdmin: SqlSchema.findOneOption({
    Request: Schema.Void,
    Result: existingRow,
    execute: () => sql`
      SELECT 1
      FROM ${users}
      WHERE ${users.role} = ${adminRole}
        AND ${users.deletionRequestedAt} IS NULL
      LIMIT 1
    `,
  }),
  findOtherAdmin: SqlSchema.findOneOption({
    Request: UserId,
    Result: existingRow,
    execute: userId => sql`
      SELECT 1
      FROM ${users}
      WHERE ${users.role} = ${adminRole}
        AND ${users.id} <> ${userId}
        AND ${users.deletionRequestedAt} IS NULL
      LIMIT 1
    `,
  }),
})
