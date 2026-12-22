import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { contentAssets, contentUploads } from '~backend/database/tables/learning-content.js'

const uploads = contentUploads.as('u')

const assets = contentAssets.as('a')

const upload = Table.select(contentUploads.pick('id', 'mediaType', 'createdAt'))

const staleUpload = Table.select({
  id: uploads.id,
  isRecorded: Table.expression(Schema.Boolean)`${assets.id} IS NOT NULL`,
})

export const makeContentUploadStatements = (sql: SqlClient.SqlClient) => ({
  find: SqlSchema.findOneOption({
    Request: ContentAssetId,
    Result: upload.Result,
    execute: assetId => sql`
      SELECT ${upload.columns}
      FROM ${contentUploads}
      WHERE ${contentUploads.id} = ${assetId}
      LIMIT 1
    `,
  }),
  findStale: SqlSchema.findOneOption({
    Request: Schema.Struct({ id: ContentAssetId, cutoff: DateTimeUtc }),
    Result: staleUpload.Result,
    execute: ({ id, cutoff }) => sql`
      SELECT ${staleUpload.columns}
      FROM ${uploads}
      LEFT JOIN ${assets} ON ${assets.id} = ${uploads.id}
      WHERE ${uploads.id} = ${id}
        AND ${uploads.createdAt} <= ${cutoff}
      LIMIT 1
    `,
  }),
  findCreatedBefore: SqlSchema.findAll({
    Request: Schema.Struct({ until: DateTimeUtc, limit: Schema.Int }),
    Result: staleUpload.Result,
    execute: ({ until, limit }) => sql`
      SELECT ${staleUpload.columns}
      FROM ${uploads}
      LEFT JOIN ${assets} ON ${assets.id} = ${uploads.id}
      WHERE ${uploads.createdAt} <= ${until}
      ORDER BY ${uploads.createdAt}, ${uploads.id}
      LIMIT ${limit}
    `,
  }),
  add: SqlSchema.void({
    Request: contentUploads.insertSchema('id', 'mediaType', 'createdAt'),
    execute: values => sql`INSERT INTO ${contentUploads} ${sql.insert(values)}`,
  }),
  trackStorageWrite: SqlSchema.void({
    Request: contentUploads.insertSchema('id', 'mediaType', 'createdAt'),
    execute: values => sql`
      INSERT INTO ${contentUploads} ${sql.insert(values)}
      ON CONFLICT (${Table.names(contentUploads.id)})
      DO UPDATE SET ${Table.assignExcluded(contentUploads.createdAt)}
    `,
  }),
  lock: SqlSchema.void({
    Request: ContentAssetId,
    execute: assetId => sql`
      SELECT ${contentUploads.id}
      FROM ${contentUploads}
      WHERE ${contentUploads.id} = ${assetId}
      FOR UPDATE
    `,
  }),
  remove: SqlSchema.void({
    Request: ContentAssetId,
    execute: assetId => sql`
      DELETE FROM ${contentUploads}
      WHERE ${contentUploads.id} = ${assetId}
    `,
  }),
})
