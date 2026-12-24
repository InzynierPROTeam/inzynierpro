import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, type Option } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import { PersonalQuestionReader } from './ports/PersonalQuestionReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly documentId: Option.Option<ReferenceDocumentId>
  readonly page: CursorPageRequest
}

export const execute = Effect.fn('GetFavoriteQuestionsQuery.execute')(function* ({
  userId,
  pathId,
  documentId,
  page,
}: Input) {
  const preparationAccessService = yield* PreparationAccessService
  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })
  const personalQuestionReader = yield* PersonalQuestionReader

  return yield* personalQuestionReader.favorites(userId, pathId, documentId, page)
})
