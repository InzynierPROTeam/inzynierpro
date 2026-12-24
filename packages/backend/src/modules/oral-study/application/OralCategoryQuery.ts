import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { currentLearningRound } from '~backend/modules/learning/public.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { OralCategoryNotOnPath } from '~backend/modules/oral-study/domain/Errors.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

export const getOralCategory = Effect.fn('Study.getOralCategory')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  categoryId: OralQuestionCategoryId,
) {
  yield* PreparationAccess.use(access => access.require(userId, pathId, { part: oralExamAccess }))
  const oralStudyReader = yield* OralStudyReader
  const round = currentLearningRound(yield* oralStudyReader.learningRound(userId, pathId))

  const category = yield* oralStudyReader.category(userId, pathId, round, categoryId, Option.none())

  if (Option.isNone(category)) {
    return yield* new OralCategoryNotOnPath()
  }

  return { category: category.value }
})
