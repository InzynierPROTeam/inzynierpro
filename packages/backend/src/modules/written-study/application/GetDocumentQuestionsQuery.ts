import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import { StudyMaterialReader } from './ports/StudyMaterialReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly documentId: ReferenceDocumentId
  readonly page: CursorPageRequest
}

export const execute = Effect.fn('GetDocumentQuestionsQuery.execute')(function* ({
  userId,
  pathId,
  documentId,
  page,
}: Input) {
  const preparationAccessService = yield* PreparationAccessService
  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })
  const studyMaterialReader = yield* StudyMaterialReader

  return yield* studyMaterialReader.documentQuestions(userId, pathId, documentId, page)
})
