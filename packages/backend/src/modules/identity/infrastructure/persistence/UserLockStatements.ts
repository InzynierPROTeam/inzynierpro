import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { users } from '~backend/database/tables/identity.js'
import * as Table from '~backend/runtime/database/Table.js'

const lockedUser = Table.select(users.pick('id'))

export const makeUserLockStatements = (sql: SqlClient.SqlClient) => ({
  lockUser: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      SELECT ${lockedUser.columns}
      FROM ${users}
      WHERE ${users.id} = ${userId}
      LIMIT 1
      FOR NO KEY UPDATE
    `,
  }),
  lockUsersNotPendingDeletion: SqlSchema.findAll({
    Request: Schema.Array(UserId),
    Result: lockedUser.Result,
    execute: userIds => sql`
      SELECT ${lockedUser.columns}
      FROM ${users}
      WHERE ${users.id} IN ${sql.in(userIds)}
        AND ${users.deletionRequestedAt} IS NULL
      FOR KEY SHARE
    `,
  }),
})
