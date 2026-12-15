import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type DocumentEditionId,
  fullContentAvailability,
  metadataOnlyAvailability,
  editorialConsolidationText,
  pdfOnlyAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { amendmentUnresolved } from '@inzpro/domain/modules/learning-content/eli-build'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  createEditionOperation,
  editEditionOperation,
  publishEditionOperation,
  setCurrentEditionOperation,
  changeEditionSharingOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import { SourceConflict, UnknownReferenceDocument } from '../domain/errors.js'
import type { EditionDetails, EditionSharing } from '../domain/source.model.js'
import { EditorialChangeService } from './editorial-change.service.js'
import { LearningContentRepository } from './learning-content.repository.js'
import { requireEdition } from './source-edition.query.js'
import { SourceReader } from './source.reader.js'
import { SourceRepository } from './source.repository.js'

const requireDraftEdition = Effect.fn('LearningContent.requireDraftEdition')(function* (
  id: DocumentEditionId,
) {
  const edition = yield* requireEdition(id)

  if (Option.isSome(edition.publishedAt)) {
    return yield* new SourceConflict()
  }

  return edition
})

const checkStructure = Effect.fn('LearningContent.checkStructure')(function* (
  id: DocumentEditionId,
  availability: EditionSharing['availability'],
) {
  if (availability === fullContentAvailability && !(yield* (yield* SourceReader).hasSections(id))) {
    return yield* new SourceConflict()
  }
})

const checkFile = Effect.fn('LearningContent.checkFile')(function* ({
  availability,
  pdfAssetId,
  downloadable,
}: Pick<EditionDetails, 'availability' | 'pdfAssetId' | 'downloadable'>) {
  if (downloadable && (availability === metadataOnlyAvailability || Option.isNone(pdfAssetId))) {
    return yield* new SourceConflict()
  }

  if (Option.isNone(pdfAssetId)) {
    if (availability === pdfOnlyAvailability) {
      return yield* new SourceConflict()
    }

    return
  }

  if (Option.isNone(yield* (yield* SourceReader).pdf(pdfAssetId.value))) {
    return yield* new SourceConflict()
  }
})

export const createEdition = Effect.fn('LearningContent.createEdition')(function* (
  userId: UserId,
  documentId: ReferenceDocumentId,
  input: EditionDetails,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeSource(
      userId,
      ({ id: resourceId }) => ({ operation: createEditionOperation, resourceId }),
      Effect.gen(function* () {
        if (Option.isNone(yield* (yield* SourceReader).find(documentId))) {
          return yield* new UnknownReferenceDocument()
        }

        yield* checkFile(input)

        return yield* (yield* SourceRepository).createEdition({ ...input, documentId })
      }),
    ),
  )
})

export const editEdition = Effect.fn('LearningContent.editEdition')(function* (
  userId: UserId,
  id: DocumentEditionId,
  input: EditionDetails,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeSource(
      userId,
      ({ id: resourceId }) => ({ operation: editEditionOperation, resourceId }),
      Effect.gen(function* () {
        const current = yield* requireDraftEdition(id)

        if (
          Option.getOrNull(input.pdfAssetId) !== Option.getOrNull(current.pdfAssetId) &&
          (yield* (yield* SourceReader).hasOfficialFiles(id))
        ) {
          return yield* new SourceConflict()
        }

        yield* checkFile(input)
        yield* (yield* SourceRepository).editEdition({ ...input, id })

        return { id }
      }),
    ),
  )
})

export const publishEdition = Effect.fn('LearningContent.publishEdition')(function* (
  userId: UserId,
  id: DocumentEditionId,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeSource(
      userId,
      ({ id: resourceId }) => ({ operation: publishEditionOperation, resourceId }),
      Effect.gen(function* () {
        const edition = yield* requireDraftEdition(id)

        if (
          edition.amendingProvisions.length > 0 !==
          (edition.textKind === editorialConsolidationText)
        ) {
          return yield* new SourceConflict()
        }

        yield* checkFile(edition)

        if (yield* (yield* SourceReader).hasBuildWarning(id, amendmentUnresolved)) {
          return yield* new SourceConflict()
        }

        yield* checkStructure(id, edition.availability)
        yield* (yield* LearningContentRepository).publishEdition(id)

        return { id }
      }),
    ),
  )
})

export const setCurrentEdition = Effect.fn('LearningContent.setCurrentEdition')(function* (
  userId: UserId,
  id: DocumentEditionId,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeSource(
      userId,
      ({ id: resourceId }) => ({
        operation: setCurrentEditionOperation,
        resourceId,
      }),
      Effect.gen(function* () {
        const edition = yield* requireEdition(id)

        if (Option.isNone(edition.publishedAt)) {
          return yield* new SourceConflict()
        }

        yield* (yield* LearningContentRepository).makeCurrentEdition(edition.documentId, id)

        return { id }
      }),
    ),
  )
})

export const changeEditionSharing = Effect.fn('LearningContent.changeEditionSharing')(function* (
  userId: UserId,
  id: DocumentEditionId,
  input: EditionSharing,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeSource(
      userId,
      ({ id: resourceId }) => ({
        operation: changeEditionSharingOperation,
        resourceId,
      }),
      Effect.gen(function* () {
        const edition = yield* requireEdition(id)

        if (Option.isSome(edition.publishedAt)) {
          yield* checkStructure(id, input.availability)
        }

        yield* checkFile({ ...input, pdfAssetId: edition.pdfAssetId })
        yield* (yield* SourceRepository).share({ ...input, id })

        return { id }
      }),
    ),
  )
})
