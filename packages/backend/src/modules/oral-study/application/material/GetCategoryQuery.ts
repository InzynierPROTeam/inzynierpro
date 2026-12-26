import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { currentLearningRound } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import { StudyCategoryNotFound } from '../OralStudyErrors.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly categoryId: OralQuestionCategoryId
}

export const execute = Effect.fn('OralStudy.GetCategoryQuery.execute')(function* ({
  userId,
  pathId,
  categoryId,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  yield* preparationAccess.require(userId, pathId, { part: oralExamAccess })
  const studyMaterialReader = yield* StudyMaterialReader
  const round = currentLearningRound(yield* studyMaterialReader.learningRound(userId, pathId))

  const category = yield* studyMaterialReader.category(
    userId,
    pathId,
    round,
    categoryId,
    Option.none(),
  )

  if (Option.isNone(category)) {
    return yield* new StudyCategoryNotFound()
  }

  return { category: category.value }
})
