import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { ReferenceDocumentReader } from '~backend/modules/learning-content/application/ReferenceDocumentReader.js'
import type { PackageDocument } from '~backend/modules/learning-content/domain/DocumentPackageModel.js'
import type {
  PublishedReferenceDocument,
  ReferenceDocumentSummary,
} from '~backend/modules/learning-content/domain/ReferenceDocumentModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeReferenceDocumentStatements } from './ReferenceDocumentStatements.js'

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

export const layer = Layer.effect(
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
      }, InfrastructureError.wrap('ReferenceDocumentReader')),
      pathDocuments: Effect.fn('ReferenceDocumentReader.pathDocuments')(function* (pathId, req) {
        const page = yield* statements.paginate({ pathId }, req)

        return mapCursorPage(page, toDocumentSummary)
      }, InfrastructureError.wrap('ReferenceDocumentReader')),
      pathDocument: Effect.fn('ReferenceDocumentReader.pathDocument')(function* (
        pathId,
        code,
        editionId,
      ) {
        const document = yield* statements.findPathDocument({
          pathId,
          code,
          editionId: editionId ?? Option.none(),
        })

        return Option.map(document, toPublishedDocument)
      }, InfrastructureError.wrap('ReferenceDocumentReader')),
      packageDocuments: Effect.fn('ReferenceDocumentReader.packageDocuments')(function* (pathId) {
        const rows = yield* statements.findPackageDocuments(pathId)

        return rows.map(toPackageDocument)
      }, InfrastructureError.wrap('ReferenceDocumentReader')),
      editionSectionsAt: Effect.fn('ReferenceDocumentReader.editionSectionsAt')(
        (editionId, addresses) =>
          statements
            .findSectionsAt({ editionId, addresses })
            .pipe(InfrastructureError.wrap('ReferenceDocumentReader')),
      ),
      siblingOrderedEditionSections: Effect.fn(
        'ReferenceDocumentReader.siblingOrderedEditionSections',
      )(function* (editionId) {
        return yield* statements.findEditionSections(editionId)
      }, InfrastructureError.wrap('ReferenceDocumentReader')),
    })
  }),
)
