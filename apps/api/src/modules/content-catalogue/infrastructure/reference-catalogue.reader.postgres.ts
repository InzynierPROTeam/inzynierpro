import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapOffsetPage } from '~api/lib/offset-pagination.js'
import { toContentCatalogueReadError } from '~api/modules/content-catalogue/application/errors.js'
import {
  documentTree,
  inDocumentOrder,
} from '~api/modules/learning-content/domain/document-section.rules.js'

import { ReferenceCatalogueReader } from '../application/reference-catalogue.reader.js'
import { toContentPath } from './catalogue-shared.reader.postgres.js'
import { makeReferenceCatalogueStatements } from './reference-catalogue.statements.postgres.js'

export const ReferenceCatalogueReaderLive = Layer.effect(
  ReferenceCatalogueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeReferenceCatalogueStatements(sql)

    return ReferenceCatalogueReader.of({
      documents: Effect.fn('ReferenceCatalogueReader.documents')(function* (filter) {
        const documents = yield* statements.paginateDocuments(filter, filter)

        const documentIds = documents.data.map(document => document.id)

        const paths = Arr.isReadonlyArrayNonEmpty(documentIds)
          ? yield* statements.findDocumentPaths(documentIds)
          : []

        return mapOffsetPage(
          documents,
          ({ id, abbreviation, title, editionId, editionLabel, hasStructure, pageCount }) => ({
            id,
            abbreviation,
            title,
            paths: paths.filter(path => path.documentId === id).map(toContentPath),
            currentEdition: Option.map(
              Option.all({ id: editionId, label: editionLabel }),
              edition => ({ ...edition, hasStructure, pageCount }),
            ),
          }),
        )
      }, toContentCatalogueReadError),
      documentFragment: Effect.fn('ReferenceCatalogueReader.documentFragment')(function* (
        documentId,
        address,
      ) {
        const rows = yield* statements.findDocumentFragment({ documentId, address })

        return Option.map(
          Arr.findFirst(rows, row => row.address === address),
          root => ({
            edition: { id: root.editionId, label: root.editionLabel },
            sections: documentTree(rows).unitWithDescendants(root),
          }),
        )
      }, toContentCatalogueReadError),
      documentSections: Effect.fn('ReferenceCatalogueReader.documentSections')(function* (
        documentId,
      ) {
        const rows = yield* statements.findDocumentSections(documentId)

        return Option.map(Arr.head(rows), row => ({
          edition: { id: row.editionId, label: row.editionLabel },
          sections: inDocumentOrder(rows),
        }))
      }, toContentCatalogueReadError),
      documentPdfStorageKey: Effect.fn('ReferenceCatalogueReader.documentPdfStorageKey')(function* (
        documentId,
      ) {
        const found = yield* statements.findDocumentPdfStorageKey(documentId)

        return Option.map(found, row => row.storageKey)
      }, toContentCatalogueReadError),
      paths: Effect.fn('ReferenceCatalogueReader.paths')(function* (filter) {
        const paths = yield* statements.paginatePaths(filter, filter)

        return mapOffsetPage(paths, toContentPath)
      }, toContentCatalogueReadError),
    })
  }),
)
