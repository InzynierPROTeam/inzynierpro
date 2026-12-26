import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { users } from '~backend/database/tables/identity.js'
import * as Table from '~backend/runtime/database/Table.js'

const pendingAccount = Table.select(users.pick('id'))

export const makeAccountDeletionReadStatements = (sql: SqlClient.SqlClient) => ({
  findPending: SqlSchema.findAll({
    Request: Schema.Struct({
      requestedBefore: DateTimeUtc,
      after: Schema.OptionFromNullOr(UserId),
      limit: Schema.Int,
    }),
    Result: pendingAccount.Result,
    execute: ({ requestedBefore, after, limit }) => sql`
      SELECT ${pendingAccount.columns}
      FROM ${users}
      WHERE ${users.deletionRequestedAt} < ${requestedBefore}
        AND (${after}::uuid IS NULL OR ${users.id} > ${after}::uuid)
      ORDER BY ${users.id}
      LIMIT ${limit}
    `,
  }),
})
