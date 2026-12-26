import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'

import { LinkedQuestionReader } from './ports/LinkedQuestionReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly code: ReferenceDocumentCode
  readonly editionId?: Option.Option<DocumentEditionId>
}

export const execute = Effect.fn('LearningContent.GetUnitQuestionCountsQuery.execute')(function* (
  input: Input,
) {
  const preparationAccess = yield* PreparationAccess
  const referenceDocuments = yield* ReferenceDocuments
  const linkedQuestionReader = yield* LinkedQuestionReader
  const { userId, pathId, code, editionId = Option.none() } = input

  const assignment = yield* preparationAccess.require(userId, pathId)
  const document = yield* referenceDocuments.requireFullContent(userId, pathId, code, editionId)

  return yield* linkedQuestionReader.unitQuestionCounts(
    { pathId, documentId: document.id },
    assignment.accessScope,
    document.edition.id,
  )
})
