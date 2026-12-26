import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import { ReferenceDocumentNotFound } from '../../domain/SourceErrors.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { SourceReader } from '../ports/SourceReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly code: ReferenceDocumentCode
  readonly editionId: Option.Option<DocumentEditionId>
}

export const execute = Effect.fn('Sources.GetPathDocumentQuery.execute')(function* (input: Input) {
  const preparationAccess = yield* PreparationAccess

  yield* preparationAccess.require(input.userId, input.pathId)

  const referenceDocumentReader = yield* ReferenceDocumentReader
  const sourceReader = yield* SourceReader

  const document = yield* referenceDocumentReader.pathDocument(
    input.userId,
    input.pathId,
    input.code,
    input.editionId,
  )

  if (Option.isNone(document)) {
    return yield* new ReferenceDocumentNotFound()
  }

  const { edition } = document.value
  const files = edition.downloadable ? yield* sourceReader.officialFiles(edition.id) : []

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
