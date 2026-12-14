import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~api/lib/cursor-pagination.js'
import { toLearningContentReadError } from '~api/modules/learning-content/application/errors.js'
import { ReferenceDocumentReader } from '~api/modules/learning-content/application/reference-document.reader.js'
import type { PackageDocument } from '~api/modules/learning-content/domain/document-package.model.js'
import { inDocumentOrder } from '~api/modules/learning-content/domain/document-section.rules.js'
import type {
  PublishedReferenceDocument,
  ReferenceDocumentSummary,
} from '~api/modules/learning-content/domain/reference-document.model.js'

import { makeReferenceDocumentStatements } from './reference-document.statements.postgres.js'

type ReferenceDocumentStatements = ReturnType<typeof makeReferenceDocumentStatements>

type PublishedDocumentRecord = Option.Option.Value<
  Effect.Success<ReturnType<ReferenceDocumentStatements['findPathDocument']>>
>

type DocumentSummaryRecord = Effect.Success<
  ReturnType<ReferenceDocumentStatements['paginate']>
>['data'][number]

type PackageDocumentRecord = Effect.Success<
  ReturnType<ReferenceDocumentStatements['findPackageDocuments']>
>[number]

const toPublishedDocument = (row: PublishedDocumentRecord): PublishedReferenceDocument => ({
  id: row.id,
  code: row.code,
  kind: row.kind,
  abbreviation: row.abbreviation,
  title: row.title,
  description: row.description,
  edition: {
    id: row.editionId,
    label: row.editionLabel,
    textKind: row.textKind,
    effectiveFrom: row.effectiveFrom,
    externalUrl: row.externalUrl,
    availability: row.availability,
    downloadable: row.downloadable,
    pdfAssetId: row.pdfAssetId,
  },
})

const toDocumentSummary = ({
  position: _position,
  ...summary
}: DocumentSummaryRecord): ReferenceDocumentSummary => summary

const toPackageDocument = ({
  availability,
  pageCount,
  sizeBytes,
  ...row
}: PackageDocumentRecord): PackageDocument => ({
  ...row,
  contentAvailability: availability,
  pdf: Option.zipWith(pageCount, Option.fromNullOr(sizeBytes), (pages, size) => ({
    pageCount: pages,
    size,
  })),
})

export const ReferenceDocumentReaderLive = Layer.effect(
  ReferenceDocumentReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeReferenceDocumentStatements(sql)

    return ReferenceDocumentReader.of({
      documentsExist: Effect.fn('ReferenceDocumentReader.documentsExist')(function* (documentIds) {
        const ids = Arr.dedupe(documentIds)

        if (!Arr.isReadonlyArrayNonEmpty(ids)) {
          return true
        }

        const rows = yield* statements.findExisting(ids)

        return rows.length === ids.length
      }, toLearningContentReadError),
      pathDocuments: Effect.fn('ReferenceDocumentReader.pathDocuments')(function* (pathId, req) {
        const page = yield* statements.paginate({ pathId }, req)

        return mapCursorPage(page, toDocumentSummary)
      }, toLearningContentReadError),
      pathDocument: Effect.fn('ReferenceDocumentReader.pathDocument')(function* (pathId, code) {
        const document = yield* statements.findPathDocument({ pathId, code })

        return Option.map(document, toPublishedDocument)
      }, toLearningContentReadError),
      packageDocuments: Effect.fn('ReferenceDocumentReader.packageDocuments')(function* (pathId) {
        const rows = yield* statements.findPackageDocuments(pathId)

        return rows.map(toPackageDocument)
      }, toLearningContentReadError),
      editionSections: Effect.fn('ReferenceDocumentReader.editionSections')(function* (editionId) {
        return inDocumentOrder(yield* statements.findEditionSections(editionId))
      }, toLearningContentReadError),
    })
  }),
)
