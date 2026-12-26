import { UserId } from '@inzpro/domain/modules/identity/user'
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
  referenceDocuments,
  pathScopeDocuments,
} from '~backend/database/tables/sources.js'
import { storedFiles } from '~backend/database/tables/storage.js'
import { cursorQuery } from '~backend/runtime/database/CursorPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

const scopeDocuments = pathScopeDocuments.as('scope')

const assigned = scopeDocuments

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

const scopeColumns = assigned.pick('depth', 'partialScope')

const documentSummary = Table.select({
  ...summaryColumns,
  editionLabel: editions.label,
  ...scopeColumns,
  position: assigned.position,
})

const publishedDocument = Table.select({
  ...summaryColumns,
  description: documents.description,
  ...scopeColumns,
  coveredUnits: assigned.coveredUnits,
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

const PathLearner = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

export const makeReferenceDocumentReadStatements = (sql: SqlClient.SqlClient) => {
  const publishedDocumentEditions = (
    userId: string,
    pathId: string,
    editionId: string | null,
  ) => sql`
    FROM learner_scope_documents(${userId}, ${pathId}) AS scope
    JOIN ${documents} ON ${documents.id} = ${assigned.documentId}
    JOIN ${editions} ON ${editions.documentId} = ${documents.id}
      AND ${editions.id} = COALESCE(${editionId}, ${assigned.editionId}, ${documents.currentEditionId})
      AND ${editions.publishedAt} IS NOT NULL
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
      Request: PathLearner,
      Result: documentSummary.Result,
      key: Schema.Struct({ position: PathDocumentPosition }),
      order: [['position', assigned.position, 'asc']],
      rows: ({ userId, pathId }, window) => sql`
        SELECT ${documentSummary.columns}
        ${publishedDocumentEditions(userId, pathId, null)}
        WHERE ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    findPathDocument: SqlSchema.findOneOption({
      Request: Schema.Struct({
        ...PathLearner.fields,
        code: ReferenceDocumentCode,
        editionId: Schema.OptionFromNullOr(DocumentEditionId),
      }),
      Result: publishedDocument.Result,
      execute: ({ userId, pathId, code, editionId }) => sql`
        SELECT ${publishedDocument.columns}
        ${publishedDocumentEditions(userId, pathId, editionId)}
        WHERE ${documents.code} = ${code}
        LIMIT 1
      `,
    }),
    findPackageDocuments: SqlSchema.findAll({
      Request: PathLearner,
      Result: packageDocument.Result,
      execute: ({ userId, pathId }) => sql`
        SELECT ${packageDocument.columns}
        ${publishedDocumentEditions(userId, pathId, null)}
        LEFT JOIN ${assets} ON ${assets.id} = ${editions.pdfAssetId}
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
