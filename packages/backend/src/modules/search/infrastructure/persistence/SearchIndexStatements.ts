import { Uuid } from '@inzpro/domain/common/id'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'

import { IndexTarget } from '../../domain/IndexTarget.js'

export const makeSearchIndexStatements = (sql: SqlClient.SqlClient) => ({
  refresh: SqlSchema.void({
    Request: Schema.Struct({ target: IndexTarget, id: Uuid }),
    execute: ({ target, id }) => sql`SELECT refresh_search(${target},${id})`,
  }),
  rebuild: SqlSchema.void({
    Request: Schema.Void,
    execute: () => sql`SELECT refresh_search(NULL,NULL)`,
  }),
})
