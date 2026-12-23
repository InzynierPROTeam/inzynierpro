import { Effect, Schema } from 'effect'
import { SqlClient } from 'effect/sql'

export const privatePathTables = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  const rows = yield* sql`SELECT c.table_name FROM information_schema.columns c
 JOIN information_schema.tables t ON t.table_schema=c.table_schema AND t.table_name=c.table_name
 WHERE c.table_schema=current_schema() AND t.table_type='BASE TABLE' AND c.column_name IN ('user_id','qualification_path_id')
 GROUP BY c.table_name HAVING count(*)=2 ORDER BY c.table_name`

  const tables = yield* Schema.decodeUnknownEffect(
    Schema.Array(Schema.Struct({ tableName: Schema.String })),
  )(rows)

  return tables.map(({ tableName }) => tableName)
})

const ColumnDefinition = Schema.Struct({
  tableName: Schema.String,
  columnName: Schema.String,
  dataType: Schema.String,
  isNullable: Schema.Literals(['YES', 'NO']),
  isFilledByDatabase: Schema.Boolean,
})

export const columnDefinitions = (tables: ReadonlyArray<string>) =>
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const rows = yield* sql`SELECT table_name,column_name,data_type,is_nullable,
 (column_default IS NOT NULL OR is_generated='ALWAYS' OR is_identity='YES') AS is_filled_by_database FROM information_schema.columns
 WHERE table_schema=current_schema() AND table_name IN ${sql.in(tables)}`

    return yield* Schema.decodeUnknownEffect(Schema.Array(ColumnDefinition))(rows)
  })

export const tableNames = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  const rows = yield* sql`SELECT table_name FROM information_schema.tables
 WHERE table_schema=current_schema() AND table_type='BASE TABLE' ORDER BY table_name`

  const tables = yield* Schema.decodeUnknownEffect(
    Schema.Array(Schema.Struct({ tableName: Schema.String })),
  )(rows)

  return tables.map(({ tableName }) => tableName)
})
