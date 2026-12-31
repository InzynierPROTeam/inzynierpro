import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'

export const removeEditor = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  return SqlSchema.void({
    Request: UserId,
    execute: id => sql`DELETE FROM users WHERE id=${id}`,
  })
})

export const ageClaim = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  return SqlSchema.void({
    Request: Uuid,
    execute: id =>
      sql`UPDATE question_candidates SET claim_expires_at=now()-interval '1 minute' WHERE id=${id}`,
  })
})
