import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { type EliBuildId, EliWarningIndex } from '@inzpro/domain/modules/learning-content/eli-build'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option, Stream } from 'effect'
import type { OffsetPageRequest } from '~backend/database/OffsetPagination.js'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { FileStorage, signedReadLifetime } from '~backend/runtime/storage/FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import { inDocumentOrder } from '../domain/DocumentSectionRules.js'
import { warningIdentity } from '../domain/EliBuildRules.js'
import { UnknownReferenceDocument } from '../domain/Errors.js'
import { ReferenceDocumentReader } from './ReferenceDocumentReader.js'
import { SourceReader } from './SourceReader.js'

export const requireEdition = Effect.fn('LearningContent.requireEdition')(function* (
  id: DocumentEditionId,
) {
  const row = yield* (yield* SourceReader).edition(id)

  if (Option.isNone(row)) {
    return yield* new UnknownReferenceDocument()
  }

  return row.value
})

export const listEditions = Effect.fn('LearningContent.listEditions')(function* (
  userId: UserId,
  documentId: ReferenceDocumentId,
  request: OffsetPageRequest<never>,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(userId, sourcesManagePermission))
  const sourceReader = yield* SourceReader

  if (Option.isNone(yield* sourceReader.find(documentId))) {
    return yield* new UnknownReferenceDocument()
  }

  return yield* sourceReader.editions(documentId, request)
})

export const getEdition = Effect.fn('LearningContent.getEdition')(function* (
  userId: UserId,
  id: DocumentEditionId,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(userId, sourcesManagePermission))
  const edition = yield* requireEdition(id)

  const sourceReader = yield* SourceReader

  const storedFiles = yield* StoredFiles

  const [reviewBuildId, asset] = yield* Effect.all(
    [
      sourceReader.firstEditionBuild(id),
      Option.match(edition.pdfAssetId, {
        onSome: storedFiles.pdf,
        onNone: () => Effect.succeedNone,
      }),
    ],
    { concurrency: 'unbounded' },
  )

  if (Option.isNone(edition.pdfAssetId)) {
    return { edition, reviewBuildId, pdf: Option.none() }
  }

  if (Option.isNone(asset)) {
    return yield* new UnknownReferenceDocument()
  }

  const url = yield* (yield* FileStorage).signedGetUrl(asset.value.storageKey, signedReadLifetime)

  return { edition, reviewBuildId, pdf: Option.some({ url, pageCount: asset.value.pageCount }) }
})

export const listRelocations = Effect.fn('LearningContent.listRelocations')(function* (
  userId: UserId,
  id: DocumentEditionId,
  request: OffsetPageRequest<never>,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(userId, sourcesManagePermission))
  yield* requireEdition(id)

  return yield* (yield* SourceReader).relocations(id, request)
})

export const warningReports = Effect.fn('LearningContent.warningReports')(function* (
  id: DocumentEditionId,
) {
  const sourceReader = yield* SourceReader

  return Stream.paginate(Option.none<EliBuildId>(), after =>
    sourceReader.warningReports(id, after).pipe(
      Effect.map(rows => {
        const last = rows.at(-1)

        return [rows, last ? Option.some(Option.some(last.id)) : Option.none()] as const
      }),
    ),
  )
})

export const unresolvedEditionWarnings = Effect.fn('LearningContent.unresolvedEditionWarnings')(
  function* (id: DocumentEditionId) {
    const seen = new Set<string>()

    return yield* (yield* warningReports(id)).pipe(
      Stream.map(({ id: buildId, report }) =>
        Option.toArray(report).flatMap(row =>
          row.warnings.flatMap((warning, index) => {
            const key = warningIdentity(warning)

            if (warning.handled || seen.has(key)) {
              return []
            }

            seen.add(key)

            return [{ ...warning, buildId, index: EliWarningIndex.make(index) }]
          }),
        ),
      ),
      Stream.runCollect,
      Effect.map(rows => rows.flat()),
    )
  },
)

export const getEditionSections = Effect.fn('LearningContent.getEditionSections')(function* (
  userId: UserId,
  id: DocumentEditionId,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(userId, sourcesManagePermission))
  const edition = yield* requireEdition(id)
  const sourceReader = yield* SourceReader

  const [sections, previous, warnings, relocations] = yield* Effect.all(
    [
      (yield* ReferenceDocumentReader).siblingOrderedEditionSections(id),
      sourceReader.previousStructuredEdition(
        edition.documentId,
        edition.effectiveFrom,
        Option.some(id),
      ),
      unresolvedEditionWarnings(id),
      sourceReader.comparisonRelocations(id),
    ],
    { concurrency: 'unbounded' },
  )

  return {
    sections: inDocumentOrder(sections),
    previousEditionId: Option.map(previous, row => row.id),
    relocations,
    warnings,
  }
})
