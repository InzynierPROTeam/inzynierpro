import { Effect, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'

export const makeTestDatabaseStatements = (sql: SqlClient.SqlClient) => ({
  drop: SqlSchema.void({
    Request: Schema.String,
    execute: name => sql`DROP DATABASE IF EXISTS ${sql(name)} WITH (FORCE)`,
  }),
  create: SqlSchema.void({
    Request: Schema.Struct({ name: Schema.String, template: Schema.String }),
    execute: ({ name, template }) => sql`CREATE DATABASE ${sql(name)} TEMPLATE ${sql(template)}`,
  }),
  findCurrent: SqlSchema.findOne({
    Request: Schema.Void,
    Result: Schema.Struct({ name: Schema.String }),
    execute: () => sql`SELECT current_database() AS name`,
  }),
})

export const testDatabaseStatements = Effect.map(SqlClient.SqlClient, makeTestDatabaseStatements)
