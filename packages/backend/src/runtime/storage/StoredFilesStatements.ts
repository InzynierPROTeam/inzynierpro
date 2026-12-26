import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import {
  ContentAssetId,
  ImageDimension,
  ImageMediaType,
  imageMediaTypes,
  pdfMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import { Effect, Schema } from 'effect'
import { SqlClient, SqlResolver, SqlSchema } from 'effect/sql'
import { pendingFiles, storedFiles } from '~backend/database/tables/storage.js'
import * as Table from '~backend/runtime/database/Table.js'

const location = Table.select(storedFiles.pick('id', 'storageKey'))

const imageFile = Table.select(
  storedFiles.pick('id', 'storageKey', 'mediaType', 'width', 'height', 'sizeBytes'),
)

const ImageFileRecord = Schema.Struct({
  ...imageFile.Result.fields,
  mediaType: ImageMediaType,
  width: ImageDimension,
  height: ImageDimension,
})

const pdfFile = Table.select(
  storedFiles.pick('id', 'storageKey', 'mediaType', 'sizeBytes', 'pageCount'),
)

const PdfFileRecord = Schema.Struct({
  ...pdfFile.Result.fields,
  mediaType: Schema.Literal(pdfMediaType),
  pageCount: DocumentPageCount,
})

const pending = Table.select(
  pendingFiles.pick('storageKey', 'purpose', 'ownerId', 'mediaType', 'createdAt'),
)

const makeStatements = (sql: SqlClient.SqlClient) => ({
  findLocations: SqlSchema.findAll({
    Request: Schema.Array(ContentAssetId),
    Result: location.Result,
    execute: ids => sql`
      SELECT ${location.columns}
      FROM ${storedFiles}
      WHERE ${storedFiles.id} IN ${sql.in(ids)}
    `,
  }),
  findImageLocations: SqlSchema.findAll({
    Request: Schema.Array(ContentAssetId),
    Result: location.Result,
    execute: ids => sql`
      SELECT ${location.columns}
      FROM ${storedFiles}
      WHERE ${storedFiles.id} IN ${sql.in(ids)}
        AND ${storedFiles.mediaType} IN ${sql.in(imageMediaTypes)}
    `,
  }),
  image: SqlResolver.request(
    SqlResolver.findById({
      Id: ContentAssetId,
      Result: ImageFileRecord,
      ResultId: row => row.id,
      execute: ids => sql`
        SELECT ${imageFile.columns}
        FROM ${storedFiles}
        WHERE ${storedFiles.id} IN ${sql.in(ids)}
          AND ${storedFiles.mediaType} IN ${sql.in(imageMediaTypes)}
      `,
    }),
  ),
  pdf: SqlResolver.request(
    SqlResolver.findById({
      Id: ContentAssetId,
      Result: PdfFileRecord,
      ResultId: row => row.id,
      execute: ids => sql`
        SELECT ${pdfFile.columns}
        FROM ${storedFiles}
        WHERE ${storedFiles.id} IN ${sql.in(ids)}
          AND ${storedFiles.mediaType} = ${pdfMediaType}
      `,
    }),
  ),
  add: SqlSchema.void({
    Request: storedFiles.insertSchema(
      'id',
      'storageKey',
      'mediaType',
      'width',
      'height',
      'sizeBytes',
      'pageCount',
    ),
    execute: values => sql`INSERT INTO ${storedFiles} ${sql.insert(values)}`,
  }),
  addPending: SqlSchema.void({
    Request: pendingFiles.insertSchema(
      'storageKey',
      'purpose',
      'ownerId',
      'mediaType',
      'createdAt',
    ),
    execute: values => sql`INSERT INTO ${pendingFiles} ${sql.insert(values)}`,
  }),
  findPending: SqlSchema.findOneOption({
    Request: Schema.String,
    Result: pending.Result,
    execute: storageKey => sql`
      SELECT ${pending.columns}
      FROM ${pendingFiles}
      WHERE ${pendingFiles.storageKey} = ${storageKey}
    `,
  }),
  findPendingUntil: SqlSchema.findAll({
    Request: Schema.Struct({
      until: DateTimeUtc,
      after: Schema.Struct({ createdAt: DateTimeUtc, storageKey: Schema.String }),
      limit: Schema.Int,
    }),
    Result: pending.Result,
    execute: ({ until, after, limit }) => sql`
      SELECT ${pending.columns}
      FROM ${pendingFiles}
      WHERE ${pendingFiles.createdAt} <= ${until}
        AND (${pendingFiles.createdAt}, ${pendingFiles.storageKey}) > (${after.createdAt}, ${after.storageKey})
      ORDER BY ${pendingFiles.createdAt}, ${pendingFiles.storageKey}
      LIMIT ${limit}
    `,
  }),
  claimPending: SqlSchema.findOneOption({
    Request: Schema.Struct({ storageKey: Schema.String, after: DateTimeUtc }),
    Result: Schema.Struct({ storageKey: Schema.String }),
    execute: ({ storageKey, after }) => sql`
      DELETE FROM ${pendingFiles}
      WHERE ${pendingFiles.storageKey} = ${storageKey}
        AND ${pendingFiles.createdAt} > ${after}
      RETURNING ${pendingFiles.storageKey}
    `,
  }),
  removePending: SqlSchema.void({
    Request: Schema.String,
    execute: storageKey => sql`
      DELETE FROM ${pendingFiles}
      WHERE ${pendingFiles.storageKey} = ${storageKey}
    `,
  }),
})

export const storedFilesStatements = Effect.map(SqlClient.SqlClient, makeStatements)
