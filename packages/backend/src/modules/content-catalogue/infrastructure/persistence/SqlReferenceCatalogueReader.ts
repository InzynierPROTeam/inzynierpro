import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ReferenceCatalogueReader } from '../../application/ports/ReferenceCatalogueReader.js'
import { toContentPath } from './CatalogueReadStatements.js'
import { makeReferenceCatalogueStatements } from './ReferenceCatalogueReadStatements.js'

export const layer = Layer.effect(
  ReferenceCatalogueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeReferenceCatalogueStatements(sql)

    return ReferenceCatalogueReader.of({
      ranked: Effect.fn('ContentCatalogue.SqlReferenceCatalogueReader.ranked')(function* (filter) {
        return yield* statements.paginateRanked(filter, filter)
      }, InfrastructureError.wrap('ReferenceCatalogueReader')),
      documents: Effect.fn('ContentCatalogue.SqlReferenceCatalogueReader.documents')(function* (
        filter,
      ) {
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
      }, InfrastructureError.wrap('ReferenceCatalogueReader')),
      fragmentSource: Effect.fn('ContentCatalogue.SqlReferenceCatalogueReader.fragmentSource')(
        function* (documentId, address, editionId) {
          const rows = yield* statements.findDocumentFragment({
            documentId,
            address,
            editionId,
          })

          return Option.map(
            Arr.findFirst(rows, row => row.address === address),
            root => ({
              edition: { id: root.editionId, label: root.editionLabel },
              root,
              sections: rows,
            }),
          )
        },
        InfrastructureError.wrap('ReferenceCatalogueReader'),
      ),
      fragments: Effect.fn('ContentCatalogue.SqlReferenceCatalogueReader.fragments')(function* (
        filter,
      ) {
        return yield* statements.paginateFragments(filter, filter)
      }, InfrastructureError.wrap('ReferenceCatalogueReader')),
      siblingOrderedSections: Effect.fn(
        'ContentCatalogue.SqlReferenceCatalogueReader.siblingOrderedSections',
      )(function* (documentId) {
        const rows = yield* statements.findDocumentSections(documentId)

        return Option.map(Arr.head(rows), row => ({
          edition: { id: row.editionId, label: row.editionLabel },
          sections: rows,
        }))
      }, InfrastructureError.wrap('ReferenceCatalogueReader')),
      documentPdfStorageKey: Effect.fn(
        'ContentCatalogue.SqlReferenceCatalogueReader.documentPdfStorageKey',
      )(function* (documentId) {
        const found = yield* statements.findDocumentPdfStorageKey(documentId)

        return Option.map(found, row => row.storageKey)
      }, InfrastructureError.wrap('ReferenceCatalogueReader')),
      paths: Effect.fn('ContentCatalogue.SqlReferenceCatalogueReader.paths')(function* (filter) {
        const paths = yield* statements.paginatePaths(filter, filter)

        return mapOffsetPage(paths, toContentPath)
      }, InfrastructureError.wrap('ReferenceCatalogueReader')),
    })
  }),
)
