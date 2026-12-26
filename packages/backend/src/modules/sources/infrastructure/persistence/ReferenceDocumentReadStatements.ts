import {
  DocumentEditionId,
  DocumentPageCount,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  PathDocumentPosition,
  ReferenceDocumentCode,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  documentEditions,
  documentSectionContents,
  editionOfficialFiles,
  pathDocuments,
  referenceDocuments,
} from '~backend/database/tables/sources.js'
import { storedFiles } from '~backend/database/tables/storage.js'
import { cursorQuery } from '~backend/runtime/database/CursorPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

const assigned = pathDocuments.as('pd')

const documents = referenceDocuments.as('d')

const editions = documentEditions.as('e')

const assets = storedFiles.as('a')

const officialFiles = editionOfficialFiles.as('f')

const officialAssets = storedFiles.as('oa')

const packagePageCount = Table.expression(Schema.OptionFromNullOr(DocumentPageCount))`
  COALESCE(
    (
      SELECT SUM(${officialAssets.pageCount})::integer
      FROM ${officialFiles}
      JOIN ${officialAssets} ON ${officialAssets.id} = ${officialFiles.assetId}
      WHERE ${officialFiles.editionId} = ${editions.id}
    ),
    ${assets.pageCount}
  )
`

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
  pageCount: packagePageCount,
  sizeBytes: Table.nullable(assets.sizeBytes),
})

const section = Table.select(
  documentSectionContents.pick('address', 'parentAddress', 'title', 'marker', 'status', 'content'),
)

const existingRow = Schema.Struct({})

export const makeReferenceDocumentReadStatements = (sql: SqlClient.SqlClient) => {
  const publishedDocumentEditions = (editionId: string | null) => sql`
    FROM ${assigned}
    JOIN ${documents} ON ${documents.id} = ${assigned.documentId}
    JOIN ${editions} ON ${editions.documentId} = ${documents.id}
      AND ${editions.id} = COALESCE(${editionId}, ${documents.currentEditionId})
      AND ${editions.publishedAt} IS NOT NULL
  `

  const publishedPathDocuments = (pathId: string, editionId: string | null) => sql`
    ${publishedDocumentEditions(editionId)}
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
        ${publishedPathDocuments(pathId, null)}
          AND ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    findPathDocument: SqlSchema.findOneOption({
      Request: Schema.Struct({
        pathId: QualificationPathId,
        code: ReferenceDocumentCode,
        editionId: Schema.OptionFromNullOr(DocumentEditionId),
      }),
      Result: publishedDocument.Result,
      execute: ({ pathId, code, editionId }) => sql`
        SELECT ${publishedDocument.columns}
        ${publishedPathDocuments(pathId, editionId)}
          AND ${documents.code} = ${code}
        LIMIT 1
      `,
    }),
    findPackageDocuments: SqlSchema.findAll({
      Request: QualificationPathId,
      Result: packageDocument.Result,
      execute: pathId => sql`
        SELECT ${packageDocument.columns}
        ${publishedDocumentEditions(null)}
        LEFT JOIN ${assets} ON ${assets.id} = ${editions.pdfAssetId}
        WHERE ${assigned.qualificationPathId} = ${pathId}
        ORDER BY ${assigned.position}
      `,
    }),
    findSectionsAt: SqlSchema.findAll({
      Request: Schema.Struct({
        editionId: DocumentEditionId,
        addresses: Schema.Array(DocumentSectionAddress),
      }),
      Result: section.Result,
      execute: ({ editionId, addresses }) => sql`
        SELECT ${section.columns}
        FROM ${documentSectionContents}
        WHERE ${documentSectionContents.editionId} = ${editionId}
          AND ${documentSectionContents.address} = ANY(${addresses}::text[])
        ORDER BY ${documentSectionContents.address}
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
