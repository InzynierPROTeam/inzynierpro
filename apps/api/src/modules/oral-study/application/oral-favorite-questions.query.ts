import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, type Option } from 'effect'
import type { CursorPageRequest } from '~api/lib/cursor-pagination.js'
import { OralStudyReader } from '~api/modules/oral-study/application/oral-study.reader.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'

export const getOralFavoriteQuestions = Effect.fn('Study.getOralFavoriteQuestions')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  categoryId: Option.Option<OralQuestionCategoryId>,
  page: CursorPageRequest,
) {
  yield* requirePathAccess(userId, pathId, { part: oralExamAccess })
  const oralStudyReader = yield* OralStudyReader

  return yield* oralStudyReader.favoriteQuestions(userId, pathId, categoryId, page)
})
