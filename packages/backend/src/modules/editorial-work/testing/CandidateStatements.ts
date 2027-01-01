import { Uuid } from '@inzpro/domain/common/id'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Schema } from 'effect'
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

export const importedCandidates = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  const batch = SqlSchema.findOne({
    Request: Schema.fromJsonString(Schema.Json),
    Result: Schema.Struct({ id: Uuid }),
    execute: catalogue => sql`
      INSERT INTO candidate_batches (origin, label, catalogue)
      VALUES ('initial', 'Import', ${catalogue}::jsonb)
      RETURNING id`,
  })

  const candidate = SqlSchema.findOne({
    Request: Schema.Struct({
      batchId: Uuid,
      kind: Schema.String,
      metadata: Schema.fromJsonString(Schema.Json),
    }),
    Result: Schema.Struct({ id: Uuid }),
    execute: ({ batchId, kind, metadata }) => sql`
      INSERT INTO question_candidates (batch_id, origin, external_id, kind, question, metadata)
      VALUES (${batchId}, 'initial', uuidv7(), ${kind}, 'Pytanie z importu', ${metadata}::jsonb)
      RETURNING id`,
  })

  const approval = SqlSchema.void({
    Request: Schema.Struct({ sourceId: Uuid, mappings: Schema.fromJsonString(Schema.Json) }),
    execute: ({ sourceId, mappings }) => sql`
      INSERT INTO oral_category_approvals (source_id, mappings) VALUES (${sourceId}, ${mappings}::jsonb)`,
  })

  const decision = SqlSchema.void({
    Request: Schema.Struct({
      id: Uuid,
      status: Schema.String,
      reason: Schema.NullOr(Schema.String),
    }),
    execute: ({ id, status, reason }) => sql`
      WITH decided AS (
        UPDATE question_candidates SET status = ${status} WHERE id = ${id} RETURNING id
      )
      INSERT INTO candidate_events (candidate_id, status, reason)
      SELECT id, ${status}, ${reason} FROM decided`,
  })

  return { approval, batch, candidate, decision }
})
