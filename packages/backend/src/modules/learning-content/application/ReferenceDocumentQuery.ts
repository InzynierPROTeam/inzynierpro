import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { UnknownReferenceDocument } from '~backend/modules/learning-content/domain/Errors.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

import { ReferenceDocumentReader } from './ReferenceDocumentReader.js'
import { SourceReader } from './SourceReader.js'

export const getReferenceDocument = Effect.fn('LearningContent.getReferenceDocument')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  code: ReferenceDocumentCode,
  editionId: Option.Option<DocumentEditionId> = Option.none(),
) {
  yield* requirePathAccess(userId, pathId)

  const referenceDocumentReader = yield* ReferenceDocumentReader
  const document = yield* referenceDocumentReader.pathDocument(pathId, code, editionId)

  if (Option.isNone(document)) {
    return yield* new UnknownReferenceDocument()
  }

  const edition = document.value.edition
  const files = edition.downloadable ? yield* (yield* SourceReader).officialFiles(edition.id) : []

  return {
    ...document.value,
    files: files.map(({ assetId, title, pageCount, sourceUrl }) => ({
      assetId,
      title,
      pageCount,
      sourceUrl,
    })),
  }
})
