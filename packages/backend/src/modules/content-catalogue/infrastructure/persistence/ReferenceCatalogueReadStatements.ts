import {
  DocumentEditionId,
  DocumentPageCount,
  metadataOnlyAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  documentEditions,
  documentSectionContents,
  pathDocuments,
  referenceDocuments,
} from '~backend/database/tables/sources.js'
import { storedFiles } from '~backend/database/tables/storage.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'

import { fragmentSectionFields } from '../../domain/ReferenceCatalogueModel.js'
import {
  catalogueFragments,
  contentPaths,
  PathRow,
  pathRowFields,
} from './CatalogueReadStatements.js'

const documents = referenceDocuments.as('d')

const editions = documentEditions.as('e')

const pdfAssets = storedFiles.as('pdf')

const sections = documentSectionContents.as('s')

const onPathDocuments = pathDocuments.as('pd')

const DocumentRow = Schema.Struct({
  id: ReferenceDocumentId,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
  editionId: Schema.OptionFromNullOr(DocumentEditionId),
  editionLabel: Schema.OptionFromNullOr(Schema.NonEmptyString),
  hasStructure: Schema.Boolean,
  pageCount: Schema.OptionFromNullOr(DocumentPageCount),
})

const FragmentRow = Schema.Struct({
  ...fragmentSectionFields,
  editionId: DocumentEditionId,
  editionLabel: Schema.NonEmptyString,
})

const StorageKeyRow = Schema.Struct({ storageKey: Schema.NonEmptyString })

const DocumentPathRow = Schema.Struct({
  ...pathRowFields,
  documentId: ReferenceDocumentId,
})

const DocumentFilter = Schema.Struct({
  search: Schema.optional(Schema.String),
  id: Schema.optional(ReferenceDocumentId),
})

const PathFilter = Schema.Struct({
  search: Schema.optional(Schema.String),
  id: Schema.optional(QualificationPathId),
})

export const makeReferenceCatalogueStatements = (sql: SqlClient.SqlClient) => {
  const { matchingChoice, pathColumns, pathSource } = catalogueFragments(sql)

  const currentEditions = sql`
    ${documents}
    JOIN ${editions} ON ${editions.id} = ${documents.currentEditionId}
      AND ${editions.publishedAt} IS NOT NULL
  `

  const matchingDocuments = (filter: typeof DocumentFilter.Encoded) => {
    const search = filter.search?.trim()

    return sql.and([
      search
        ? sql`strpos(lower(${documents.abbreviation} || ' ' || ${documents.title}), lower(${search})) > 0`
        : sql`true`,
      filter.id ? sql`${documents.id} = ${filter.id}` : sql`true`,
    ])
  }

  return {
    paginateDocuments: offsetQuery(sql, {
      Request: DocumentFilter,
      Result: DocumentRow,
      sort: {
        columns: { abbreviation: documents.abbreviation },
        defaultColumn: 'abbreviation',
        uniqueColumn: documents.id,
      },
      rows: filter => sql`
        SELECT
          ${documents.id},
          ${documents.abbreviation},
          ${documents.title},
          ${editions.id} AS edition_id,
          ${editions.label} AS edition_label,
          ${pdfAssets.pageCount},
          EXISTS (
            SELECT 1
            FROM ${sections}
            WHERE ${sections.editionId} = ${editions.id}
          ) AS has_structure
        FROM ${documents}
        LEFT JOIN ${editions} ON ${editions.id} = ${documents.currentEditionId}
          AND ${editions.publishedAt} IS NOT NULL
        LEFT JOIN ${pdfAssets} ON ${pdfAssets.id} = ${editions.pdfAssetId}
        WHERE ${matchingDocuments(filter)}
      `,
    }),
    paginatePaths: offsetQuery(sql, {
      Request: PathFilter,
      Result: PathRow,
      sort: {
        columns: { name: contentPaths.name },
        defaultColumn: 'name',
        uniqueColumn: contentPaths.id,
      },
      rows: filter => sql`
        SELECT ${pathColumns}
        FROM ${pathSource}
        WHERE ${matchingChoice(contentPaths, filter)}
      `,
    }),
    findDocumentPaths: SqlSchema.findAll({
      Request: Schema.Array(ReferenceDocumentId),
      Result: DocumentPathRow,
      execute: documentIds => sql`
        SELECT ${onPathDocuments.documentId}, ${pathColumns}
        FROM ${pathSource}
        JOIN ${onPathDocuments}
          ON ${onPathDocuments.qualificationPathId} = ${contentPaths.id}
        WHERE ${onPathDocuments.documentId} IN ${sql.in(documentIds)}
        ORDER BY ${contentPaths.name}, ${contentPaths.id}
      `,
    }),
    findDocumentFragment: SqlSchema.findAll({
      Request: Schema.Struct({
        documentId: ReferenceDocumentId,
        address: DocumentSectionAddress,
      }),
      Result: FragmentRow,
      execute: ({ documentId, address }) => sql`
        WITH RECURSIVE unit AS (
          SELECT
            ${sections.editionId},
            ${editions.label} AS edition_label,
            ${sections.address},
            ${sections.parentAddress},
            ${sections.position},
            ${sections.title},
            ${sections.marker},
            ${sections.status},
            ${sections.content}
          FROM ${currentEditions}
          JOIN ${sections} ON ${sections.editionId} = ${editions.id}
            AND ${sections.address} = ${address}
          WHERE ${documents.id} = ${documentId}
          UNION ALL
          SELECT
            ${sections.editionId},
            unit.edition_label,
            ${sections.address},
            ${sections.parentAddress},
            ${sections.position},
            ${sections.title},
            ${sections.marker},
            ${sections.status},
            ${sections.content}
          FROM unit
          JOIN ${sections} ON ${sections.editionId} = unit.edition_id
            AND ${sections.parentAddress} = unit.address
        )
        SELECT *
        FROM unit
        ORDER BY position
      `,
    }),
    findDocumentSections: SqlSchema.findAll({
      Request: ReferenceDocumentId,
      Result: FragmentRow,
      execute: documentId => sql`
        SELECT
          ${sections.editionId},
          ${editions.label} AS edition_label,
          ${sections.address},
          ${sections.parentAddress},
          ${sections.title},
          ${sections.marker},
          ${sections.status},
          ${sections.content}
        FROM ${currentEditions}
        JOIN ${sections} ON ${sections.editionId} = ${editions.id}
        WHERE ${documents.id} = ${documentId}
        ORDER BY ${sections.position}
      `,
    }),
    findDocumentPdfStorageKey: SqlSchema.findOneOption({
      Request: ReferenceDocumentId,
      Result: StorageKeyRow,
      execute: documentId => sql`
        SELECT ${pdfAssets.storageKey}
        FROM ${currentEditions}
        JOIN ${pdfAssets} ON ${pdfAssets.id} = ${editions.pdfAssetId}
        WHERE ${documents.id} = ${documentId}
          AND ${editions.availability} <> ${metadataOnlyAvailability}
        LIMIT 1
      `,
    }),
  }
}
