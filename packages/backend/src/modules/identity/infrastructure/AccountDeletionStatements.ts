import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { authAccounts, authSessions, users } from '~backend/database/tables/identity.js'

export const makeAccountDeletionStatements = (sql: SqlClient.SqlClient) => ({
  requestDeletion: SqlSchema.void({
    Request: Schema.Struct({ userId: UserId, requestedAt: DateTimeUtc }),
    execute: ({ userId, requestedAt }) => sql`
      UPDATE ${users}
      SET ${Table.names(users.deletionRequestedAt)} = COALESCE(${users.deletionRequestedAt}, ${requestedAt})
      WHERE ${users.id} = ${userId}
    `,
  }),
  lockAccountPendingDeletion: SqlSchema.findOneOption({
    Request: UserId,
    Result: Schema.Struct({}),
    execute: userId => sql`
      SELECT 1
      FROM ${users}
      WHERE ${users.id} = ${userId}
        AND ${users.deletionRequestedAt} IS NOT NULL
      LIMIT 1
      FOR UPDATE
    `,
  }),
  deleteSessions: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${authSessions}
      WHERE ${authSessions.userId} = ${userId}
    `,
  }),
  deleteAccounts: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${authAccounts}
      WHERE ${authAccounts.userId} = ${userId}
    `,
  }),
  deleteUser: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${users}
      WHERE ${users.id} = ${userId}
    `,
  }),
})
