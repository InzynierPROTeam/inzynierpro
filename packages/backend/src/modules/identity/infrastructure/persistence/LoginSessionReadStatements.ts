import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { LoginSessionId } from '@inzpro/domain/modules/identity/login-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { type SqlClient } from 'effect/sql'
import { authSessions } from '~backend/database/tables/identity.js'
import { cursorQuery } from '~backend/runtime/database/CursorPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

const loginSession = Table.select(
  authSessions.pick('id', 'token', 'userAgent', 'createdAt', 'expiresAt'),
)

export const makeLoginSessionReadStatements = (sql: SqlClient.SqlClient) => ({
  paginateSessions: cursorQuery(sql, {
    Request: Schema.Struct({ userId: UserId }),
    Result: loginSession.Result,
    key: Schema.Struct({ createdAt: DateTimeUtc, id: LoginSessionId }),
    order: [
      ['createdAt', authSessions.createdAt, 'desc'],
      ['id', authSessions.id, 'desc'],
    ],
    rows: ({ userId }, window) => sql`
      SELECT ${loginSession.columns}
      FROM ${authSessions}
      WHERE ${authSessions.userId} = ${userId}
        AND ${authSessions.expiresAt} > NOW()
        AND ${window.after}
      ORDER BY ${window.orderBy}
      LIMIT ${window.limit}
    `,
  }),
})
