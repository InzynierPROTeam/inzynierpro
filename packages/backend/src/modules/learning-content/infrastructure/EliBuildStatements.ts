import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { eliBuilds as builds } from '~backend/database/tables/learning-content.js'

const build = Table.select(builds.pick('id', 'identifier', 'amendments', 'editionId', 'report'))

export const makeEliBuildStatements = (sql: SqlClient.SqlClient) => ({
  find: SqlSchema.findOneOption({
    Request: EliBuildId,
    Result: build.Result,
    execute: id => sql`
      SELECT ${build.columns}
      FROM ${builds}
      WHERE ${builds.id} = ${id}
      LIMIT 1
    `,
  }),
  latest: SqlSchema.findOneOption({
    Request: builds.insertSchema('identifier', 'amendments'),
    Result: build.Result,
    execute: ({ identifier, amendments }) => sql`
      SELECT ${build.columns}
      FROM ${builds}
      WHERE ${builds.identifier} = ${identifier}
        AND ${builds.amendments} IS NOT DISTINCT FROM ${amendments}::jsonb
      ORDER BY ${builds.id} DESC
      LIMIT 1
    `,
  }),
  create: SqlSchema.findOne({
    Request: builds.insertSchema('identifier', 'amendments'),
    Result: Schema.Struct({ id: EliBuildId }),
    execute: values => sql`
      INSERT INTO ${builds} ${sql.insert(values)}
      RETURNING ${builds.id}
    `,
  }),
  complete: SqlSchema.void({
    Request: Schema.Struct({
      id: EliBuildId,
      ...builds.updateSchema('editionId', 'report').fields,
    }),
    execute: ({ id, ...values }) => sql`
      UPDATE ${builds}
      SET ${sql.update(values)}
      WHERE ${builds.id} = ${id}
    `,
  }),
})
