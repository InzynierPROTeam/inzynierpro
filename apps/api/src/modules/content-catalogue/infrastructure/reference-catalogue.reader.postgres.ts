import {
  DocumentEditionId,
  DocumentPageCount,
  metadataOnlyAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Array as Arr, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { makeOffsetPaginator, mapOffsetPage } from '~api/lib/offset-pagination.js'
import {
  documentTree,
  inDocumentOrder,
} from '~api/modules/learning-content/domain/document-section.rules.js'
import { DocumentSection } from '~api/modules/learning-content/domain/reference-document.model.js'

import { ReferenceCatalogueReader } from '../application/reference-catalogue.reader.js'
import {
  PathRow,
  catalogueFragments,
  pathRowFields,
  toContentPath,
  toReadError,
} from './catalogue-fragments.reader.postgres.js'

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
  ...DocumentSection.fields,
  editionId: DocumentEditionId,
  editionLabel: Schema.NonEmptyString,
})

const StorageKeyRows = Schema.Array(Schema.Struct({ storageKey: Schema.NonEmptyString }))

const DocumentPathRow = Schema.Struct({ ...pathRowFields, documentId: ReferenceDocumentId })

export const ReferenceCatalogueReaderLive = Layer.effect(
  ReferenceCatalogueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const { pathColumns, pathSource } = catalogueFragments(sql)

    const paginateDocuments = makeOffsetPaginator(sql, {
      columns: { abbreviation: sql`abbreviation` },
      defaultColumn: 'abbreviation',
      uniqueColumn: sql`d.id`,
    })

    const currentEditions = sql`reference_documents d
 JOIN document_editions e ON e.id=d.current_edition_id AND e.published_at IS NOT NULL`

    const paginatePaths = makeOffsetPaginator(sql, {
      columns: { name: sql`p.name` },
      defaultColumn: 'name',
      uniqueColumn: sql`p.id`,
    })

    return ReferenceCatalogueReader.of({
      documents: Effect.fn('ReferenceCatalogueReader.documents')(function* (filter) {
        const search = filter.search?.trim()

        const where = sql.and([
          search
            ? sql`strpos(lower(d.abbreviation || ' ' || d.title),lower(${search}))>0`
            : sql`true`,
          filter.id ? sql`d.id=${filter.id}` : sql`true`,
        ])

        const documents = yield* paginateDocuments(filter, {
          count: sql`SELECT count(*)::int AS total FROM reference_documents d WHERE ${where}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT d.id,d.abbreviation,d.title,e.id AS edition_id,e.label AS edition_label,pdf.page_count,
 EXISTS(SELECT 1 FROM document_section_contents s WHERE s.edition_id=e.id) AS has_structure
 FROM reference_documents d
 LEFT JOIN document_editions e ON e.id=d.current_edition_id AND e.published_at IS NOT NULL
 LEFT JOIN content_assets pdf ON pdf.id=e.pdf_asset_id
 WHERE ${where} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(DocumentRow))),
            ),
        })

        const documentIds = documents.data.map(document => document.id)

        const paths = Arr.isReadonlyArrayNonEmpty(documentIds)
          ? yield* sql`SELECT pd.document_id,${pathColumns} FROM ${pathSource}
 JOIN path_documents pd ON pd.qualification_path_id=p.id
 WHERE pd.document_id IN ${sql.in(documentIds)}
 ORDER BY p.name,p.id`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(DocumentPathRow))),
            )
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
      }, toReadError),
      documentFragment: Effect.fn('ReferenceCatalogueReader.documentFragment')(function* (
        documentId,
        address,
      ) {
        const rows = yield* sql`WITH RECURSIVE unit AS (
 SELECT s.edition_id,e.label AS edition_label,s.address,s.parent_address,s.position,s.title,s.marker,s.status,s.content
 FROM ${currentEditions}
 JOIN document_section_contents s ON s.edition_id=e.id AND s.address=${address}
 WHERE d.id=${documentId}
 UNION ALL
 SELECT s.edition_id,unit.edition_label,s.address,s.parent_address,s.position,s.title,s.marker,s.status,s.content
 FROM unit
 JOIN document_section_contents s ON s.edition_id=unit.edition_id AND s.parent_address=unit.address
 )
 SELECT * FROM unit ORDER BY position`.pipe(
          Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(FragmentRow))),
        )

        return Option.map(
          Arr.findFirst(rows, row => row.address === address),
          root => ({
            edition: { id: root.editionId, label: root.editionLabel },
            sections: documentTree(rows).unitWithDescendants(root),
          }),
        )
      }, toReadError),
      documentSections: Effect.fn('ReferenceCatalogueReader.documentSections')(function* (
        documentId,
      ) {
        const rows =
          yield* sql`SELECT s.edition_id,e.label AS edition_label,s.address,s.parent_address,s.title,s.marker,s.status,s.content
 FROM ${currentEditions}
 JOIN document_section_contents s ON s.edition_id=e.id
 WHERE d.id=${documentId}
 ORDER BY s.position`.pipe(Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(FragmentRow))))

        return Option.map(Arr.head(rows), row => ({
          edition: { id: row.editionId, label: row.editionLabel },
          sections: inDocumentOrder(rows),
        }))
      }, toReadError),
      documentPdfStorageKey: Effect.fn('ReferenceCatalogueReader.documentPdfStorageKey')(function* (
        documentId,
      ) {
        const rows = yield* sql`SELECT a.storage_key FROM ${currentEditions}
 JOIN content_assets a ON a.id=e.pdf_asset_id
 WHERE d.id=${documentId} AND e.availability<>${metadataOnlyAvailability} LIMIT 1`.pipe(
          Effect.flatMap(Schema.decodeUnknownEffect(StorageKeyRows)),
        )

        return Option.map(Arr.head(rows), row => row.storageKey)
      }, toReadError),
      paths: Effect.fn('ReferenceCatalogueReader.paths')(function* (filter) {
        const search = filter.search?.trim()

        const where = sql.and([
          search ? sql`strpos(lower(p.name),lower(${search}))>0` : sql`true`,
          filter.id ? sql`p.id=${filter.id}` : sql`true`,
        ])

        const paths = yield* paginatePaths(filter, {
          count: sql`SELECT count(*)::int AS total FROM qualification_paths p WHERE ${where}`,
          select: ({ orderBy, limit, offset }) =>
            sql`SELECT ${pathColumns} FROM ${pathSource} WHERE ${where} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(PathRow))),
            ),
        })

        return mapOffsetPage(paths, toContentPath)
      }, toReadError),
    })
  }),
)
