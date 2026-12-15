import { descendingSort } from '@inzpro/domain/common/pagination'
import { ContentAssetId, pdfMediaType } from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import {
  ReferenceDocumentId,
  ReferenceDocumentCode,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { Schema } from 'effect'
import { type SqlClient, SqlResolver, SqlSchema } from 'effect/sql'
import * as Table from '~api/database/table.js'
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

export const makeSourceStatements = (sql: SqlClient.SqlClient) => ({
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
