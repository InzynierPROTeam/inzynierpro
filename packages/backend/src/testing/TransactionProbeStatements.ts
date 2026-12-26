import { Effect, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'

export const transactionProbe = Effect.fnUntraced(function* (name: string) {
  const sql = yield* SqlClient.SqlClient

  yield* Effect.acquireRelease(
    sql`CREATE TABLE ${sql(name)} (value integer UNIQUE DEFERRABLE INITIALLY DEFERRED)`,
    () => sql`DROP TABLE ${sql(name)}`.pipe(Effect.orDie),
  )

  const select = SqlSchema.findAll({
    Request: Schema.Void,
    Result: Schema.Struct({ value: Schema.Int }),
    execute: () => sql`
      SELECT value
      FROM ${sql(name)}
      ORDER BY value
    `,
  })

  return {
    add: (value: number) => sql`INSERT INTO ${sql(name)} (value) VALUES (${value})`,
    values: select().pipe(Effect.map(rows => rows.map(row => row.value))),
  }
})

export const jobEffectProbe = Effect.fnUntraced(function* (name: string) {
  const sql = yield* SqlClient.SqlClient

  yield* Effect.acquireRelease(sql`CREATE TABLE ${sql(name)} (job_id text PRIMARY KEY)`, () =>
    sql`DROP TABLE ${sql(name)}`.pipe(Effect.orDie),
  )

  const select = SqlSchema.findAll({
    Request: Schema.Void,
    Result: Schema.Struct({ jobId: Schema.String }),
    execute: () => sql`
      SELECT job_id
      FROM ${sql(name)}
    `,
  })

  return {
    applyOnce: (jobId: string) =>
      sql`INSERT INTO ${sql(name)} (job_id) VALUES (${jobId}) ON CONFLICT DO NOTHING`,
    applied: select().pipe(Effect.map(rows => rows.map(row => row.jobId))),
  }
})
