import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { currentLearningRound } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import type { FavoritesPreview } from '../../domain/SessionPreview.js'
import * as SessionSettingsPolicy from '../../domain/SessionSettingsPolicy.js'
import { PersonalQuestionReader } from '../ports/PersonalQuestionReader.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly categoryId: Option.Option<OralQuestionCategoryId>
}

export const execute = Effect.fn('OralStudy.GetFavoritesPreviewQuery.execute')(function* ({
  userId,
  pathId,
  categoryId,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  yield* preparationAccess.require(userId, pathId, { part: oralExamAccess })
  const studyMaterialReader = yield* StudyMaterialReader
  const personalQuestionReader = yield* PersonalQuestionReader

  const round = currentLearningRound(yield* studyMaterialReader.learningRound(userId, pathId))

  const category = yield* Effect.transposeOption(
    Option.map(categoryId, id =>
      studyMaterialReader.category(userId, pathId, round, id, Option.none()),
    ),
  )

  if (Option.isSome(category) && Option.isNone(category.value)) {
    return Option.none()
  }

  const favoriteQuestionCount = yield* personalQuestionReader.favoriteCount(
    userId,
    pathId,
    categoryId,
  )

  return Option.some<FavoritesPreview>({
    qualificationPathId: pathId,
    category: Option.flatten(category),
    favoriteQuestionCount,
    settings: SessionSettingsPolicy.favoritesSessionSettings(favoriteQuestionCount),
  })
})
