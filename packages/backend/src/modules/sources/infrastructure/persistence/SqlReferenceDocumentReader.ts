import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ReferenceDocumentReader } from '../../application/ports/ReferenceDocumentReader.js'
import type { PackageDocument } from '../../domain/DocumentPackageModel.js'
import type {
  PublishedReferenceDocument,
  ReferenceDocumentSummary,
} from '../../domain/ReferenceDocumentModel.js'
import { makeReferenceDocumentReadStatements } from './ReferenceDocumentReadStatements.js'

type ReferenceDocumentReadStatements = ReturnType<typeof makeReferenceDocumentReadStatements>

type PublishedDocumentRecord = Option.Option.Value<
  Effect.Success<ReturnType<ReferenceDocumentReadStatements['findPathDocument']>>
>

type DocumentSummaryRecord = Effect.Success<
  ReturnType<ReferenceDocumentReadStatements['paginate']>
>['data'][number]

type PackageDocumentRecord = Effect.Success<
  ReturnType<ReferenceDocumentReadStatements['findPackageDocuments']>
>[number]

const toPublishedDocument = (row: PublishedDocumentRecord): PublishedReferenceDocument => ({
  id: row.id,
  code: row.code,
  kind: row.kind,
  abbreviation: row.abbreviation,
  title: row.title,
  description: row.description,
  depth: row.depth,
  partialScope: row.partialScope,
  coveredUnits: row.coveredUnits,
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
    const statements = makeReferenceDocumentReadStatements(sql)

    return ReferenceDocumentReader.of({
      documentsExist: Effect.fn('Sources.SqlReferenceDocumentReader.documentsExist')(function* (
        documentIds,
      ) {
        const ids = Arr.dedupe(documentIds)

        if (!Arr.isReadonlyArrayNonEmpty(ids)) {
          return true
        }

        const rows = yield* statements.findExisting(ids)

        return rows.length === ids.length
      }, InfrastructureError.wrap('ReferenceDocumentReader')),
      pathDocuments: Effect.fn('Sources.SqlReferenceDocumentReader.pathDocuments')(function* (
        userId,
        pathId,
        req,
      ) {
        const page = yield* statements.paginate({ userId, pathId }, req)

        return mapCursorPage(page, toDocumentSummary)
      }, InfrastructureError.wrap('ReferenceDocumentReader')),
      pathDocument: Effect.fn('Sources.SqlReferenceDocumentReader.pathDocument')(function* (
        userId,
        pathId,
        code,
        editionId,
      ) {
        const document = yield* statements.findPathDocument({
          userId,
          pathId,
          code,
          editionId: editionId ?? Option.none(),
        })

        return Option.map(document, toPublishedDocument)
      }, InfrastructureError.wrap('ReferenceDocumentReader')),
      packageDocuments: Effect.fn('Sources.SqlReferenceDocumentReader.packageDocuments')(function* (
        userId,
        pathId,
      ) {
        const rows = yield* statements.findPackageDocuments({ userId, pathId })

        return rows.map(toPackageDocument)
      }, InfrastructureError.wrap('ReferenceDocumentReader')),
      editionSectionsAt: Effect.fn('Sources.SqlReferenceDocumentReader.editionSectionsAt')(
        (editionId, addresses) =>
          statements
            .findSectionsAt({ editionId, addresses })
            .pipe(InfrastructureError.wrap('ReferenceDocumentReader')),
      ),
      siblingOrderedEditionSections: Effect.fn(
        'Sources.SqlReferenceDocumentReader.siblingOrderedEditionSections',
      )(function* (editionId) {
        return yield* statements.findEditionSections(editionId)
      }, InfrastructureError.wrap('ReferenceDocumentReader')),
    })
  }),
)
