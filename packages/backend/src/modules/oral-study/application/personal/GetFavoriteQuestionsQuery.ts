import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, type Option } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'
import type { CursorPageRequest } from '~backend/runtime/database/CursorPagination.js'

import { PersonalQuestionReader } from '../ports/PersonalQuestionReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly categoryId: Option.Option<OralQuestionCategoryId>
  readonly page: CursorPageRequest
}

export const execute = Effect.fn('OralStudy.GetFavoriteQuestionsQuery.execute')(function* ({
  userId,
  pathId,
  categoryId,
  page,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  yield* preparationAccess.require(userId, pathId, { part: oralExamAccess })
  const personalQuestionReader = yield* PersonalQuestionReader

  return yield* personalQuestionReader.favorites(userId, pathId, categoryId, page)
})
