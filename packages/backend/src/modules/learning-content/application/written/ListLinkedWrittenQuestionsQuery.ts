import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'
import type { CursorPageRequest } from '~backend/runtime/database/CursorPagination.js'

import { LinkedQuestionReader } from '../ports/LinkedQuestionReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly code: ReferenceDocumentCode
  readonly address: DocumentSectionAddress
  readonly page: CursorPageRequest
  readonly editionId?: Option.Option<DocumentEditionId>
}

export const execute = Effect.fn('LearningContent.ListLinkedWrittenQuestionsQuery.execute')(
  function* (input: Input) {
    const preparationAccess = yield* PreparationAccess
    const referenceDocuments = yield* ReferenceDocuments
    const linkedQuestionReader = yield* LinkedQuestionReader
    const { userId, pathId, code, address, page, editionId = Option.none() } = input

    yield* preparationAccess.require(userId, pathId, { part: writtenExamAccess })
    const document = yield* referenceDocuments.requireFullContent(userId, pathId, code, editionId)

    return yield* linkedQuestionReader.linkedWrittenQuestions(
      { pathId, documentId: document.id },
      address,
      page,
    )
  },
)
