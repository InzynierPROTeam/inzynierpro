import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import {
  PathDocumentPosition,
  ReferenceDocumentCode,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~api/database/table.js'
import {
  contentAssets,
  documentEditions,
  documentSectionContents,
  pathDocuments,
  referenceDocuments,
} from '~api/database/tables/learning-content.js'
import { cursorQuery } from '~api/lib/cursor-pagination.js'

const assigned = pathDocuments.as('pd')

const documents = referenceDocuments.as('d')

const editions = documentEditions.as('e')

const assets = contentAssets.as('a')

const summaryColumns = documents.pick('id', 'code', 'kind', 'abbreviation', 'title')

const documentSummary = Table.select({
  ...summaryColumns,
  editionLabel: editions.label,
  position: assigned.position,
})

const publishedDocument = Table.select({
  ...summaryColumns,
  description: documents.description,
  editionId: editions.id,
  editionLabel: editions.label,
  ...editions.pick(
    'textKind',
    'effectiveFrom',
    'externalUrl',
    'availability',
    'downloadable',
    'pdfAssetId',
  ),
})

const packageDocument = Table.select({
  ...summaryColumns,
  editionLabel: editions.label,
  ...editions.pick('textKind', 'availability', 'downloadable'),
  pageCount: assets.pageCount,
  sizeBytes: Table.nullable(assets.sizeBytes),
})

const section = Table.select(
  documentSectionContents.pick('address', 'parentAddress', 'title', 'marker', 'status', 'content'),
)

const existingRow = Schema.Struct({})

export const makeReferenceDocumentStatements = (sql: SqlClient.SqlClient) => {
  const publishedDocumentEditions = sql`
    FROM ${assigned}
    JOIN ${documents} ON ${documents.id} = ${assigned.documentId}
    JOIN ${editions} ON ${editions.id} = ${documents.currentEditionId}
      AND ${editions.publishedAt} IS NOT NULL
  `

  const publishedPathDocuments = (pathId: string) => sql`
    ${publishedDocumentEditions}
    WHERE ${assigned.qualificationPathId} = ${pathId}
  `

  return {
    findExisting: SqlSchema.findAll({
      Request: Schema.Array(ReferenceDocumentId),
      Result: existingRow,
      execute: ids => sql`
        SELECT 1
        FROM ${referenceDocuments}
        WHERE ${referenceDocuments.id} IN ${sql.in(ids)}
      `,
    }),
    paginate: cursorQuery(sql, {
      Request: Schema.Struct({ pathId: QualificationPathId }),
      Result: documentSummary.Result,
      key: Schema.Struct({ position: PathDocumentPosition }),
      order: [['position', assigned.position, 'asc']],
      rows: ({ pathId }, window) => sql`
        SELECT ${documentSummary.columns}
        ${publishedPathDocuments(pathId)}
          AND ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    findPathDocument: SqlSchema.findOneOption({
      Request: Schema.Struct({ pathId: QualificationPathId, code: ReferenceDocumentCode }),
      Result: publishedDocument.Result,
      execute: ({ pathId, code }) => sql`
        SELECT ${publishedDocument.columns}
        ${publishedPathDocuments(pathId)}
          AND ${documents.code} = ${code}
        LIMIT 1
      `,
    }),
    findPackageDocuments: SqlSchema.findAll({
      Request: QualificationPathId,
      Result: packageDocument.Result,
      execute: pathId => sql`
        SELECT ${packageDocument.columns}
        ${publishedDocumentEditions}
        LEFT JOIN ${assets} ON ${assets.id} = ${editions.pdfAssetId}
        WHERE ${assigned.qualificationPathId} = ${pathId}
        ORDER BY ${assigned.position}
      `,
    }),
    findEditionSections: SqlSchema.findAll({
      Request: DocumentEditionId,
      Result: section.Result,
      execute: editionId => sql`
        SELECT ${section.columns}
        FROM ${documentSectionContents}
        WHERE ${documentSectionContents.editionId} = ${editionId}
        ORDER BY ${documentSectionContents.position}
      `,
    }),
  }
}
