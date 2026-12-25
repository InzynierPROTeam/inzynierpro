import { workSourceEliBuild } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { workSources } from '~backend/database/tables/editorial-work.js'
import { documentEditions, eliBuilds } from '~backend/database/tables/sources.js'

const unreviewedBuild = Table.select({
  buildId: eliBuilds.id,
  editionId: documentEditions.id,
  isPublished: Table.expression(Schema.Boolean)`${documentEditions.publishedAt} IS NOT NULL`,
})

export const makeUnreviewedBuildStatements = (sql: SqlClient.SqlClient) => ({
  lockUnreviewedBuild: SqlSchema.findOneOption({
    Request: Schema.Void,
    Result: unreviewedBuild.Result,
    execute: () => sql`
      SELECT ${unreviewedBuild.columns}
      FROM ${eliBuilds}
      JOIN ${documentEditions} ON ${documentEditions.id} = ${eliBuilds.editionId}
      WHERE NOT EXISTS (
        SELECT 1
        FROM ${workSources}
        WHERE ${workSources.type} = ${workSourceEliBuild}
          AND ${workSources.sourceId} = ${eliBuilds.id}
      )
      ORDER BY ${eliBuilds.id}
      LIMIT 1
      FOR UPDATE OF ${documentEditions}
    `,
  }),
})
