import { UserId } from '@inzpro/domain/modules/identity/user'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { users } from '~backend/database/tables/identity.js'
import * as Table from '~backend/runtime/database/Table.js'

const userProfile = Table.select({
  userId: users.id,
  ...users.pick('name', 'image', 'privateProfile'),
})

export const makeProfileReadStatements = (sql: SqlClient.SqlClient) => ({
  findProfile: SqlSchema.findOneOption({
    Request: UserId,
    Result: userProfile.Result,
    execute: userId => sql`
      SELECT ${userProfile.columns}
      FROM ${users}
      WHERE ${users.id} = ${userId}
        AND ${users.deletionRequestedAt} IS NULL
      LIMIT 1
    `,
  }),
})
