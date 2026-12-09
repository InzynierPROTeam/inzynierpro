import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { LoginSessionId } from '@inzpro/domain/modules/identity/login-session'
import { Effect, Layer, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { type KeysetWindow, makeCursorPaginator } from '~api/lib/cursor-pagination.js'

import { LoginSessionsReadError } from '../application/errors.js'
import { LoginSessionsReader } from '../application/login-sessions.reader.js'

const LoginSessionRow = Schema.Struct({
  id: LoginSessionId,
  token: Schema.NonEmptyString,
  userAgent: Schema.OptionFromNullOr(Schema.String),
  createdAt: DateTimeUtc,
  expiresAt: DateTimeUtc,
})

export const LoginSessionsReaderLive = Layer.effect(
  LoginSessionsReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const paginate = makeCursorPaginator(
      sql,
      Schema.Struct({ createdAt: DateTimeUtc, id: LoginSessionId }),
      [
        ['createdAt', sql`created_at`, 'desc'],
        ['id', sql`id`, 'desc'],
      ],
    )

    return LoginSessionsReader.of({
      sessions: Effect.fn('LoginSessionsReader.sessions')(function* (userId, page) {
        const select = (window: KeysetWindow) =>
          sql`SELECT id, token, user_agent, created_at, expires_at
              FROM auth_sessions
              WHERE user_id = ${userId} AND expires_at > now() AND ${window.after}
              ORDER BY ${window.orderBy} LIMIT ${window.limit}`.pipe(
            Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(LoginSessionRow))),
            Effect.mapError(cause => new LoginSessionsReadError({ cause })),
          )

        return yield* paginate(page, select, ({ createdAt, id }) => ({ createdAt, id }))
      }),
    })
  }),
)
