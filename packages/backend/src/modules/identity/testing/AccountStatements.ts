import { Email } from '@inzpro/domain/common/email'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'

const Account = Schema.Struct({ userId: UserId, email: Email })

const Count = Schema.Struct({
  users: Schema.Int,
  sessions: Schema.Int,
  providers: Schema.Int,
  codes: Schema.Int,
})

export const accountStatements = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  const linkProvider = SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      INSERT INTO auth_accounts (user_id, account_id, provider_id)
      VALUES (${userId}, ${userId}, 'google')
    `,
  })

  const recordsOf = SqlSchema.findOne({
    Request: Account,
    Result: Count,
    execute: ({ userId, email }) => sql`
      SELECT
        (SELECT COUNT(*)::int FROM users WHERE id = ${userId}) AS users,
        (SELECT COUNT(*)::int FROM auth_sessions WHERE user_id = ${userId}) AS sessions,
        (SELECT COUNT(*)::int FROM auth_accounts WHERE user_id = ${userId}) AS providers,
        (SELECT COUNT(*)::int FROM auth_verifications WHERE identifier LIKE '%' || ${email}) AS codes
    `,
  })

  const requestDates = SqlSchema.findAll({
    Request: Schema.Array(UserId),
    Result: Schema.Struct({
      id: UserId,
      deletionRequestedAt: Schema.NullOr(Schema.DateTimeUtcFromDate),
    }),
    execute: userIds => sql`
      SELECT id, deletion_requested_at
      FROM users
      WHERE id IN ${sql.in(userIds)}
      ORDER BY id
    `,
  })

  const expireSessions = SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      UPDATE auth_sessions
      SET expires_at = NOW() - INTERVAL '1 second'
      WHERE user_id = ${userId}
    `,
  })

  const removeSessionRecords = SqlSchema.void({
    Request: UserId,
    execute: userId => sql`DELETE FROM auth_sessions WHERE user_id = ${userId}`,
  })

  return { linkProvider, recordsOf, requestDates, expireSessions, removeSessionRecords }
})
