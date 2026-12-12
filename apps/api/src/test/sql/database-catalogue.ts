import type { UserId } from '@inzpro/domain/modules/identity/user'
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

const UserReference = Schema.Struct({ tableName: Schema.String, columnName: Schema.String })

const userReferences = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  const rows = yield* sql`SELECT c.table_name,c.column_name FROM information_schema.columns c
 JOIN information_schema.tables t ON t.table_schema=c.table_schema AND t.table_name=c.table_name
 WHERE c.table_schema=current_schema() AND t.table_type='BASE TABLE' AND c.column_name='user_id'
 UNION
 SELECT r.relname,a.attname FROM pg_constraint k
 JOIN pg_class r ON r.oid=k.conrelid
 JOIN pg_attribute a ON a.attrelid=k.conrelid AND a.attnum=ANY(k.conkey)
 WHERE k.contype='f' AND k.confrelid='users'::regclass
 ORDER BY 1,2`

  return yield* Schema.decodeUnknownEffect(Schema.Array(UserReference))(rows)
})

export const userReferencingTables = userReferences.pipe(
  Effect.map(references => [...new Set(references.map(({ tableName }) => tableName))]),
)

const RowCount = Schema.Tuple([Schema.Struct({ count: Schema.Finite })])

export const userReferencingRowCounts = (userId: UserId) =>
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const references = yield* userReferences

    const counts = yield* Effect.forEach(references, ({ tableName, columnName }) =>
      sql`SELECT count(*)::integer AS count FROM ${sql(tableName)} WHERE ${sql(columnName)}=${userId}`.pipe(
        Effect.flatMap(Schema.decodeUnknownEffect(RowCount)),
        Effect.map(([row]) => [tableName, row.count] as const),
      ),
    )

    const totals = new Map<string, number>()

    for (const [tableName, count] of counts) {
      totals.set(tableName, (totals.get(tableName) ?? 0) + count)
    }

    return Object.fromEntries(totals)
  })
