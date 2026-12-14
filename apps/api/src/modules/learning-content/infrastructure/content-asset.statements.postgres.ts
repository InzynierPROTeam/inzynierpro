import {
  ContentAssetId,
  ImageDimension,
  ImageMediaType,
  imageMediaTypes,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~api/database/table.js'
import { contentAssets } from '~api/database/tables/learning-content.js'

const assetLocation = Table.select(contentAssets.pick('id', 'storageKey'))

const imageAsset = Table.select(
  contentAssets.pick('id', 'mediaType', 'width', 'height', 'sizeBytes'),
)

const ImageAssetRecord = Schema.Struct({
  ...imageAsset.Result.fields,
  mediaType: ImageMediaType,
  width: ImageDimension,
  height: ImageDimension,
})

export const makeContentAssetStatements = (sql: SqlClient.SqlClient) => ({
  findLocations: SqlSchema.findAll({
    Request: Schema.Array(ContentAssetId),
    Result: assetLocation.Result,
    execute: assetIds => sql`
      SELECT ${assetLocation.columns}
      FROM ${contentAssets}
      WHERE ${contentAssets.id} IN ${sql.in(assetIds)}
    `,
  }),
  findImage: SqlSchema.findOneOption({
    Request: ContentAssetId,
    Result: ImageAssetRecord,
    execute: assetId => sql`
      SELECT ${imageAsset.columns}
      FROM ${contentAssets}
      WHERE ${contentAssets.id} = ${assetId}
        AND ${contentAssets.mediaType} IN ${sql.in(imageMediaTypes)}
      LIMIT 1
    `,
  }),
})
