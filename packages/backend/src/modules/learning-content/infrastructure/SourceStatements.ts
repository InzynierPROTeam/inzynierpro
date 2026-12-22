import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { descendingSort } from '@inzpro/domain/common/pagination'
import { ContentAssetId, pdfMediaType } from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliBuildId, EliBuildWarningKind } from '@inzpro/domain/modules/learning-content/eli-build'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import {
  ReferenceDocumentId,
  ReferenceDocumentCode,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { Schema } from 'effect'
import { type SqlClient, SqlResolver, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { editionOfficialFiles, eliBuilds } from '~backend/database/tables/learning-content.js'
import {
  sectionRelocations,
  documentSectionContents,
  documentEditions as editions,
  contentAssets,
  referenceDocuments as documents,
} from '~backend/database/tables/learning-content.js'
import { offsetQuery } from '~backend/database/OffsetPagination.js'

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

const relocation = Table.select(sectionRelocations.pick('fromAddress', 'toAddress', 'reason'))
const warningReportBatchSize = 32
const buildReport = Table.select(eliBuilds.pick('id', 'report'))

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
  lockEdition: SqlSchema.findOneOption({
    Request: DocumentEditionId,
    Result: editionIdentity.Result,
    execute: id =>
      sql`
      SELECT ${editionIdentity.columns}
      FROM ${editions}
      WHERE ${editions.id} = ${id}
      LIMIT 1
      FOR UPDATE
    `,
  }),
  clearSections: SqlSchema.void({
    Request: DocumentEditionId,
    execute: id =>
      sql`
      DELETE FROM ${documentSectionContents}
      WHERE ${documentSectionContents.editionId} = ${id}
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
  recordedRelocations: SqlSchema.findAll({
    Request: Schema.Struct({ fromEditionId: DocumentEditionId, toEditionId: DocumentEditionId }),
    Result: relocation.Result,
    execute: ({ fromEditionId, toEditionId }) => sql`
      SELECT ${relocation.columns}
      FROM ${sectionRelocations}
      WHERE ${sectionRelocations.editionId} = ${toEditionId}
        AND ${sectionRelocations.fromEditionId} = ${fromEditionId}
      ORDER BY ${sectionRelocations.fromAddress}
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
  firstEditionBuild: SqlSchema.findOneOption({
    Request: DocumentEditionId,
    Result: Table.select(eliBuilds.pick('id')).Result,
    execute: id => sql`
      SELECT ${eliBuilds.id}
      FROM ${eliBuilds}
      WHERE ${eliBuilds.editionId} = ${id}
      ORDER BY ${eliBuilds.id}
      LIMIT 1
    `,
  }),
  warningReport: SqlSchema.findOneOption({
    Request: Schema.Struct({ id: DocumentEditionId, buildId: EliBuildId }),
    Result: buildReport.Result,
    execute: ({ id, buildId }) => sql`
      SELECT ${buildReport.columns}
      FROM ${eliBuilds}
      WHERE ${eliBuilds.editionId} = ${id}
        AND ${eliBuilds.id} = ${buildId}
      LIMIT 1
    `,
  }),
  warningReports: SqlSchema.findAll({
    Request: Schema.Struct({ id: DocumentEditionId, after: Schema.OptionFromNullOr(EliBuildId) }),
    Result: buildReport.Result,
    execute: ({ id, after }) => sql`
      SELECT ${buildReport.columns}
      FROM ${eliBuilds}
      WHERE ${eliBuilds.editionId} = ${id}
        AND (
          ${after}::uuid IS NULL
          OR ${eliBuilds.id} > ${after}::uuid
        )
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements(${eliBuilds.report} -> 'warnings') entry
          WHERE entry ->> 'handled' IS DISTINCT FROM 'true'
            OR entry ? 'resolutionAddress'
        )
      ORDER BY ${eliBuilds.id}
      LIMIT ${warningReportBatchSize}
    `,
  }),
  updateReport: SqlSchema.void({
    Request: Schema.Struct({ id: EliBuildId, ...eliBuilds.updateSchema('report').fields }),
    execute: ({ id, ...changes }) =>
      sql`
      UPDATE ${eliBuilds}
      SET ${sql.update(changes)}
      WHERE ${eliBuilds.id} = ${id}
    `,
  }),
  firstBuildWarning: SqlSchema.findOneOption({
    Request: Schema.Struct({
      editionId: DocumentEditionId,
      kind: Schema.OptionFromNullOr(EliBuildWarningKind),
    }),
    Result: Schema.Struct({}),
    execute: ({ editionId, kind }) => {
      const match = kind === null ? sql`TRUE` : sql`entry ->> 'kind' = ${kind}`

      return sql`
      SELECT 1
      FROM ${eliBuilds}
      WHERE ${eliBuilds.editionId} = ${editionId}
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements(${eliBuilds.report} -> 'warnings') entry
          WHERE ${match}
            AND entry ->> 'handled' IS DISTINCT FROM 'true'
        )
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
    }),
    Result: editionIdentity.Result,
    execute: ({ documentId, exclude, effectiveFrom }) => sql`
      SELECT ${editionIdentity.columns}
      FROM ${editions}
      WHERE ${editions.documentId} = ${documentId}
        AND ${editions.effectiveFrom} <= ${effectiveFrom}
        AND (
          ${exclude}::uuid IS NULL
          OR ${editions.effectiveFrom} < ${effectiveFrom}
          OR ${editions.id} < ${exclude}::uuid
        )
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
