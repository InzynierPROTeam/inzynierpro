import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { descendingSort } from '@inzpro/domain/common/pagination'
import { ContentAssetId, pdfMediaType } from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliBuildWarningKind } from '@inzpro/domain/modules/learning-content/eli-build'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import {
  ReferenceDocumentId,
  ReferenceDocumentCode,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { Schema } from 'effect'
import { type SqlClient, SqlResolver, SqlSchema } from 'effect/sql'
import * as Table from '~api/database/table.js'
import { editionOfficialFiles, eliBuilds } from '~api/database/tables/learning-content.js'
import {
  documentSectionContents,
  documentEditions as editions,
  contentAssets,
  referenceDocuments as documents,
} from '~api/database/tables/learning-content.js'
import { offsetQuery } from '~api/lib/offset-pagination.js'

const fields = ['kind', 'code', 'abbreviation', 'title', 'description', 'eliIdentifier'] as const

const document = Table.select(documents.pick('id', ...fields, 'currentEditionId'))

const editionFields = [
  'label',
  'textKind',
  'effectiveFrom',
  'externalUrl',
  'pdfAssetId',
  'availability',
  'downloadable',
  'baseText',
  'amendingProvisions',
  'stateDate',
] as const

const edition = Table.select(editions.pick('id', 'documentId', ...editionFields, 'publishedAt'))

const pdf = Table.select({
  ...contentAssets.pick('id', 'storageKey', 'mediaType', 'pageCount'),
  size: contentAssets.sizeBytes,
})

const officialFile = Table.select({
  ...editionOfficialFiles.pick('assetId', 'title', 'position', 'sourceUrl'),
  ...contentAssets.pick('pageCount'),
})

const editionIdentity = Table.select(editions.pick('id'))
const lockPrefix = 'source-eli:'

export const makeSourceStatements = (sql: SqlClient.SqlClient) => ({
  lockEliIdentifier: SqlSchema.void({
    Request: EliIdentifier,
    execute: identifier =>
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${lockPrefix + identifier}, 0))`,
  }),
  byEliIdentifier: SqlSchema.findOneOption({
    Request: EliIdentifier,
    Result: document.Result,
    execute: identifier => sql`
      SELECT ${document.columns}
      FROM ${documents}
      WHERE ${documents.eliIdentifier} = ${identifier}
      LIMIT 1
    `,
  }),
  officialFiles: SqlSchema.findAll({
    Request: DocumentEditionId,
    Result: officialFile.Result,
    execute: editionId => sql`
      SELECT ${officialFile.columns}
      FROM ${editionOfficialFiles}
      JOIN ${contentAssets} ON ${contentAssets.id} = ${editionOfficialFiles.assetId}
      WHERE ${editionOfficialFiles.editionId} = ${editionId}
      ORDER BY ${editionOfficialFiles.position}
    `,
  }),
  recordOfficialFiles: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      editionOfficialFiles.insertSchema('editionId', 'assetId', 'title', 'position', 'sourceUrl'),
    ),
    execute: rows => sql`INSERT INTO ${editionOfficialFiles} ${sql.insert(rows)}`,
  }),
  firstOfficialFile: SqlSchema.findOneOption({
    Request: DocumentEditionId,
    Result: Schema.Struct({}),
    execute: editionId => sql`
      SELECT 1
      FROM ${editionOfficialFiles}
      WHERE ${editionOfficialFiles.editionId} = ${editionId}
      LIMIT 1
    `,
  }),
  firstBuildWarning: SqlSchema.findOneOption({
    Request: Schema.Struct({ editionId: DocumentEditionId, kind: EliBuildWarningKind }),
    Result: Schema.Struct({}),
    execute: ({ editionId, kind }) => {
      const warning = JSON.stringify([{ kind }])

      return sql`
      SELECT 1
      FROM ${eliBuilds}
      WHERE ${eliBuilds.editionId} = ${editionId}
        AND ${eliBuilds.amendments} IS NOT NULL
        AND (${eliBuilds.report} -> 'warnings') @> ${warning}::jsonb
      LIMIT 1
    `
    },
  }),
  matchingBaseEdition: SqlSchema.findOneOption({
    Request: Schema.Struct({
      documentId: ReferenceDocumentId,
      identifier: EliIdentifier,
      stateDate: DateTimeUtc,
      provisions: Schema.Array(Schema.String),
    }),
    Result: editionIdentity.Result,
    execute: ({ documentId, identifier, stateDate, provisions }) => {
      const encodedProvisions = JSON.stringify(provisions)

      return sql`
      SELECT ${editionIdentity.columns}
      FROM ${editions}
      WHERE ${editions.documentId} = ${documentId}
        AND ${editions.baseText} = ${identifier}
        AND ${editions.stateDate} = ${stateDate}
        AND ${editions.amendingProvisions} = ${encodedProvisions}::jsonb
        AND ${editions.pdfAssetId} IS NOT NULL
      ORDER BY ${editions.id} DESC
      LIMIT 1
    `
    },
  }),
  previousStructuredEdition: SqlSchema.findOneOption({
    Request: Schema.Struct({
      documentId: ReferenceDocumentId,
      exclude: Schema.OptionFromNullOr(DocumentEditionId),
      effectiveFrom: DateTimeUtc,
    }),
    Result: editionIdentity.Result,
    execute: ({ documentId, exclude, effectiveFrom }) => sql`
      SELECT ${editionIdentity.columns}
      FROM ${editions}
      WHERE ${editions.documentId} = ${documentId}
        AND ${editions.effectiveFrom} <= ${effectiveFrom}
        AND ${editions.id} IS DISTINCT FROM ${exclude}::uuid
        AND EXISTS (
          SELECT 1
          FROM ${documentSectionContents}
          WHERE ${documentSectionContents.editionId} = ${editions.id}
        )
      ORDER BY ${editions.effectiveFrom} DESC, ${editions.id} DESC
      LIMIT 1
    `,
  }),
  firstSection: SqlSchema.findOneOption({
    Request: DocumentEditionId,
    Result: Schema.Struct({}),
    execute: id => sql`
      SELECT 1
      FROM ${documentSectionContents}
      WHERE ${documentSectionContents.editionId} = ${id}
      LIMIT 1
    `,
  }),
  paginateEditions: offsetQuery(sql, {
    Request: ReferenceDocumentId,
    Result: edition.Result,
    sort: {
      columns: { effectiveFrom: editions.effectiveFrom },
      defaultColumn: 'effectiveFrom',
      uniqueColumn: editions.id,
      defaultDirection: descendingSort,
    },
    rows: documentId => sql`
      SELECT ${edition.columns}
      FROM ${editions}
      WHERE ${editions.documentId} = ${documentId}
    `,
  }),
  createEdition: SqlSchema.findOne({
    Request: editions.insertSchema('documentId', ...editionFields),
    Result: Schema.Struct({ id: DocumentEditionId }),
    execute: values => sql`
      INSERT INTO ${editions} ${sql.insert(values)}
      RETURNING ${editions.id}
    `,
  }),
  editEdition: SqlSchema.void({
    Request: editions.updateSchema('id', ...editionFields),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${editions}
      SET ${sql.update(changes)}
      WHERE ${editions.id} = ${id}
    `,
  }),
  share: SqlSchema.void({
    Request: editions.updateSchema('id', 'availability', 'downloadable'),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${editions}
      SET ${sql.update(changes)}
      WHERE ${editions.id} = ${id}
    `,
  }),
  paginateDocuments: offsetQuery(sql, {
    Request: Schema.Void,
    Result: document.Result,
    sort: {
      columns: { title: documents.title },
      defaultColumn: 'title',
      uniqueColumn: documents.id,
    },
    rows: () => sql`
      SELECT ${document.columns}
      FROM ${documents}
    `,
  }),
  byCode: SqlSchema.findOneOption({
    Request: ReferenceDocumentCode,
    Result: document.Result,
    execute: code => sql`
      SELECT ${document.columns}
      FROM ${documents}
      WHERE ${documents.code} = ${code}
      LIMIT 1
    `,
  }),
  create: SqlSchema.findOne({
    Result: Schema.Struct({ id: ReferenceDocumentId }),
    Request: documents.insertSchema(...fields),
    execute: values => sql`
      INSERT INTO ${documents} ${sql.insert(values)}
      RETURNING ${documents.id}
    `,
  }),
  edit: SqlSchema.void({
    Request: documents.updateSchema('id', ...fields),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${documents}
      SET ${sql.update(changes)}
      WHERE ${documents.id} = ${id}
    `,
  }),
})

export const makeSourceLookups = (sql: SqlClient.SqlClient) => ({
  pdf: SqlResolver.request(
    SqlResolver.findById({
      Id: ContentAssetId,
      Result: pdf.Result,
      ResultId: row => row.id,
      execute: ids => sql`
      SELECT ${pdf.columns}
      FROM ${contentAssets}
      WHERE ${contentAssets.id} IN ${sql.in(ids)}
      AND ${contentAssets.mediaType} = ${pdfMediaType}
    `,
    }),
  ),
  edition: SqlResolver.request(
    SqlResolver.findById({
      Id: DocumentEditionId,
      Result: edition.Result,
      ResultId: row => row.id,
      execute: ids => sql`
      SELECT ${edition.columns}
      FROM ${editions}
      WHERE ${editions.id} IN ${sql.in(ids)}
    `,
    }),
  ),
  find: SqlResolver.request(
    SqlResolver.findById({
      Id: ReferenceDocumentId,
      Result: document.Result,
      ResultId: row => row.id,
      execute: ids => sql`
      SELECT ${document.columns}
      FROM ${documents}
      WHERE ${documents.id} IN ${sql.in(ids)}
    `,
    }),
  ),
})
