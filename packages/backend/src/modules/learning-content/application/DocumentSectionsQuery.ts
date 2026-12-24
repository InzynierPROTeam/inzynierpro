import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  fullContentAvailability,
  type DocumentEditionId,
} from '@inzpro/domain/modules/learning-content/document-edition'
import type { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { inDocumentOrder } from '~backend/modules/learning-content/domain/DocumentSectionRules.js'
import {
  ReferenceDocumentTextUnavailable,
  UnknownReferenceDocument,
} from '~backend/modules/learning-content/domain/Errors.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import { ReferenceDocumentReader } from './ReferenceDocumentReader.js'

export const requireFullContentDocument = Effect.fn('LearningContent.requireFullContentDocument')(
  function* (
    pathId: QualificationPathId,
    code: ReferenceDocumentCode,
    editionId: Option.Option<DocumentEditionId> = Option.none(),
  ) {
    const referenceDocumentReader = yield* ReferenceDocumentReader
    const document = yield* referenceDocumentReader.pathDocument(pathId, code, editionId)

    if (Option.isNone(document)) {
      return yield* new UnknownReferenceDocument()
    }

    if (document.value.edition.availability !== fullContentAvailability) {
      return yield* new ReferenceDocumentTextUnavailable()
    }

    return document.value
  },
)

export const getDocumentSections = Effect.fn('LearningContent.getDocumentSections')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  code: ReferenceDocumentCode,
  editionId: Option.Option<DocumentEditionId> = Option.none(),
) {
  yield* PreparationAccess.use(access => access.require(userId, pathId))

  const document = yield* requireFullContentDocument(pathId, code, editionId)
  const referenceDocumentReader = yield* ReferenceDocumentReader

  return inDocumentOrder(
    yield* referenceDocumentReader.siblingOrderedEditionSections(document.edition.id),
  )
})
