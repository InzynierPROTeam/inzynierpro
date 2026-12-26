import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { descendingSort } from '@inzpro/domain/common/pagination'
import {
  DocumentEditionId,
  DocumentPageCount,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import {
  ReferenceDocumentId,
  ReferenceDocumentCode,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { Schema } from 'effect'
import { type SqlClient, SqlResolver, SqlSchema } from 'effect/sql'
import {
  documentEditions as editions,
  documentSectionContents,
  editionOfficialFiles,
  referenceDocuments as documents,
  sectionRelocations,
} from '~backend/database/tables/sources.js'
import { storedFiles } from '~backend/database/tables/storage.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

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

const officialFile = Table.select({
  ...editionOfficialFiles.pick('assetId', 'title', 'position', 'sourceUrl'),
  pageCount: Table.expression(DocumentPageCount)`${storedFiles.pageCount}`,
})

const editionIdentity = Table.select(editions.pick('id'))

const relocation = Table.select(sectionRelocations.pick('fromAddress', 'toAddress', 'reason'))

const relocationSource = Table.select(sectionRelocations.pick('fromAddress'))

const recordedRelocation = Table.select({
  editionId: sectionRelocations.editionId,
  ...sectionRelocations.pick('fromEditionId', 'fromAddress', 'toAddress', 'reason'),
})

const editionRange = Schema.Struct({
  documentId: ReferenceDocumentId,
  olderId: DocumentEditionId,
  olderEffectiveFrom: DateTimeUtc,
  newerId: DocumentEditionId,
  newerEffectiveFrom: DateTimeUtc,
})

export const makeSourceReadStatements = (sql: SqlClient.SqlClient) => ({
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
      JOIN ${storedFiles} ON ${storedFiles.id} = ${editionOfficialFiles.assetId}
      WHERE ${editionOfficialFiles.editionId} = ${editionId}
      ORDER BY ${editionOfficialFiles.position}
    `,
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
  firstRelocation: SqlSchema.findOneOption({
    Request: sectionRelocations.insertSchema('editionId', 'fromAddress'),
    Result: Schema.Struct({}),
    execute: ({ editionId, fromAddress }) => sql`
      SELECT 1
      FROM ${sectionRelocations}
      WHERE ${sectionRelocations.editionId} = ${editionId}
        AND ${sectionRelocations.fromAddress} = ${fromAddress}
      LIMIT 1
    `,
  }),
  paginateRelocations: offsetQuery(sql, {
    Request: DocumentEditionId,
    Result: relocation.Result,
    sort: {
      columns: { createdAt: sectionRelocations.createdAt },
      defaultColumn: 'createdAt',
      uniqueColumn: sectionRelocations.fromAddress,
      defaultDirection: descendingSort,
    },
    rows: id => sql`
      SELECT ${relocation.columns}
      FROM ${sectionRelocations}
      WHERE ${sectionRelocations.editionId} = ${id}
    `,
  }),
  relocationSources: SqlSchema.findAll({
    Request: DocumentEditionId,
    Result: relocationSource.Result,
    execute: id => sql`
      SELECT ${relocationSource.columns}
      FROM ${sectionRelocations}
      WHERE ${sectionRelocations.fromEditionId} = ${id}
    `,
  }),
  comparisonRelocations: SqlSchema.findAll({
    Request: DocumentEditionId,
    Result: relocation.Result,
    execute: id => sql`
      SELECT DISTINCT ON (${sectionRelocations.toAddress}) ${relocation.columns}
      FROM ${sectionRelocations}
      WHERE ${sectionRelocations.editionId} = ${id}
        AND ${sectionRelocations.toAddress} IN (
          SELECT ${documentSectionContents.address}
          FROM ${documentSectionContents}
          WHERE ${documentSectionContents.editionId} = ${id}
        )
      ORDER BY ${sectionRelocations.toAddress}, ${sectionRelocations.createdAt}, ${sectionRelocations.fromAddress}
    `,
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
      ORDER BY (${editions.publishedAt} IS NOT NULL) DESC, ${editions.id} DESC
      LIMIT 1
    `
    },
  }),
  previousStructuredEdition: SqlSchema.findOneOption({
    Request: Schema.Struct({
      documentId: ReferenceDocumentId,
      exclude: Schema.OptionFromNullOr(DocumentEditionId),
      effectiveFrom: DateTimeUtc,
      publishedOnly: Schema.Boolean,
    }),
    Result: editionIdentity.Result,
    execute: ({ documentId, exclude, effectiveFrom, publishedOnly }) => sql`
      SELECT ${editionIdentity.columns}
      FROM ${editions}
      WHERE ${editions.documentId} = ${documentId}
        AND ${editions.effectiveFrom} <= ${effectiveFrom}
        AND (
          ${exclude}::uuid IS NULL
          OR ${editions.effectiveFrom} < ${effectiveFrom}
          OR ${editions.id} < ${exclude}::uuid
        )
        AND (NOT ${publishedOnly}::boolean OR ${editions.publishedAt} IS NOT NULL)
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
  paginateDocuments: offsetQuery(sql, {
    Request: Schema.OptionFromNullOr(Schema.String),
    Result: document.Result,
    sort: {
      columns: { title: documents.title },
      defaultColumn: 'title',
      uniqueColumn: documents.id,
    },
    rows: search => sql`
      SELECT ${document.columns}
      FROM ${documents}
      WHERE ${
        search === null
          ? sql`TRUE`
          : sql`strpos(lower(concat_ws(' ', ${documents.abbreviation}, ${documents.code}, ${documents.title})), lower(${search})) > 0`
      }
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
  chainEditionsBetween: SqlSchema.findAll({
    Request: editionRange,
    Result: editionIdentity.Result,
    execute: request => sql`
      SELECT ${editionIdentity.columns}
      FROM ${editions}
      WHERE ${editions.documentId} = ${request.documentId}
        AND (${editions.effectiveFrom}, ${editions.id}) > (${request.olderEffectiveFrom}, ${request.olderId})
        AND (${editions.effectiveFrom}, ${editions.id}) <= (${request.newerEffectiveFrom}, ${request.newerId})
        AND (
          ${editions.id} = ${request.newerId}
          OR EXISTS (
            SELECT 1
            FROM ${documentSectionContents}
            WHERE ${documentSectionContents.editionId} = ${editions.id}
          )
          OR EXISTS (
            SELECT 1
            FROM ${sectionRelocations}
            WHERE ${sectionRelocations.editionId} = ${editions.id}
          )
        )
      ORDER BY ${editions.effectiveFrom}, ${editions.id}
    `,
  }),
  relocationsBetween: SqlSchema.findAll({
    Request: editionRange,
    Result: recordedRelocation.Result,
    execute: request => sql`
      SELECT ${recordedRelocation.columns}
      FROM ${sectionRelocations}
      JOIN ${editions} ON ${editions.id} = ${sectionRelocations.editionId}
      WHERE ${editions.documentId} = ${request.documentId}
        AND (${editions.effectiveFrom}, ${editions.id}) > (${request.olderEffectiveFrom}, ${request.olderId})
        AND (${editions.effectiveFrom}, ${editions.id}) <= (${request.newerEffectiveFrom}, ${request.newerId})
      ORDER BY ${sectionRelocations.fromAddress}
    `,
  }),
  editionRelocations: SqlSchema.findAll({
    Request: DocumentEditionId,
    Result: relocation.Result,
    execute: id => sql`
      SELECT ${relocation.columns}
      FROM ${sectionRelocations}
      WHERE ${sectionRelocations.editionId} = ${id}
      ORDER BY ${sectionRelocations.fromAddress}
    `,
  }),
})

export const makeSourceLookups = (sql: SqlClient.SqlClient) => ({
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
