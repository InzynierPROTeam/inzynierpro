import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option } from 'effect'
import type { OffsetPageRequest } from '~api/lib/offset-pagination.js'
import { requirePermission } from '~api/modules/staff/application/staff-access.policy.js'

import { inDocumentOrder } from '../domain/document-section.rules.js'
import { UnknownReferenceDocument } from '../domain/errors.js'
import { FileStorage, signedReadLifetime } from './file-storage.service.js'
import { ReferenceDocumentReader } from './reference-document.reader.js'
import { SourceReader } from './source.reader.js'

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
  yield* requirePermission(userId, sourcesManagePermission)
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
  yield* requirePermission(userId, sourcesManagePermission)
  const edition = yield* requireEdition(id)

  if (Option.isNone(edition.pdfAssetId)) {
    return { edition, pdf: Option.none() }
  }

  const asset = yield* (yield* SourceReader).pdf(edition.pdfAssetId.value)

  if (Option.isNone(asset)) {
    return yield* new UnknownReferenceDocument()
  }

  const url = yield* (yield* FileStorage).signedGetUrl(asset.value.storageKey, signedReadLifetime)

  return { edition, pdf: Option.some({ url, pageCount: asset.value.pageCount }) }
})

export const getEditionSections = Effect.fn('LearningContent.getEditionSections')(function* (
  userId: UserId,
  id: DocumentEditionId,
) {
  yield* requirePermission(userId, sourcesManagePermission)
  yield* requireEdition(id)

  return inDocumentOrder(yield* (yield* ReferenceDocumentReader).siblingOrderedEditionSections(id))
})
