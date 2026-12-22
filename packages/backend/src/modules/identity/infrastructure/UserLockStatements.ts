import { UserId } from '@inzpro/domain/modules/identity/user'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { users } from '~backend/database/tables/identity.js'

const lockedUser = Table.select(users.pick('id'))

export const makeUserLockStatements = (sql: SqlClient.SqlClient) => ({
  lockUser: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      SELECT ${lockedUser.columns}
      FROM ${users}
      WHERE ${users.id} = ${userId}
      LIMIT 1
      FOR UPDATE
    `,
  }),
})
