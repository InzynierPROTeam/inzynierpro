import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  authAccounts,
  authSessions,
  authVerifications,
  users,
} from '~backend/database/tables/identity.js'
import * as Table from '~backend/runtime/database/Table.js'

const emailCodePrefixes = ['sign-in-otp-', 'email-verification-otp-', 'forget-password-otp-']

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
  deleteEmailCodes: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${authVerifications}
      USING ${users}
      WHERE ${users.id} = ${userId}
        AND ${sql.or(
          emailCodePrefixes.map(
            prefix => sql`${authVerifications.identifier} = ${prefix} || ${users.email}`,
          ),
        )}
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
