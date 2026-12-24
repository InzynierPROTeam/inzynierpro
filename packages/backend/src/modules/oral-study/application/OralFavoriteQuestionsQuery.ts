import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, type Option } from 'effect'
import type { CursorPageRequest } from '~backend/database/CursorPagination.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

export const getOralFavoriteQuestions = Effect.fn('Study.getOralFavoriteQuestions')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  categoryId: Option.Option<OralQuestionCategoryId>,
  page: CursorPageRequest,
) {
  yield* PreparationAccess.use(access => access.require(userId, pathId, { part: oralExamAccess }))
  const oralStudyReader = yield* OralStudyReader

  return yield* oralStudyReader.favoriteQuestions(userId, pathId, categoryId, page)
})
