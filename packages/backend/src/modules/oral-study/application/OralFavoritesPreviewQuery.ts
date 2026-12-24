import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { currentLearningRound } from '~backend/modules/learning/public.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import type { OralFavoritesPreview } from '~backend/modules/oral-study/domain/OralFavoritesSessionModel.js'
import { oralReviewSettings } from '~backend/modules/oral-study/domain/OralReviewSessionRules.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

export const getOralFavoritesPreview = Effect.fn('Study.getOralFavoritesPreview')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  categoryId: Option.Option<OralQuestionCategoryId>,
) {
  yield* PreparationAccess.use(access => access.require(userId, pathId, { part: oralExamAccess }))
  const oralStudyReader = yield* OralStudyReader

  const category = yield* Effect.transposeOption(
    Option.map(categoryId, id =>
      Effect.flatMap(oralStudyReader.learningRound(userId, pathId), round =>
        oralStudyReader.category(userId, pathId, currentLearningRound(round), id, Option.none()),
      ),
    ),
  )

  if (Option.isSome(category) && Option.isNone(category.value)) {
    return Option.none()
  }

  const favoriteQuestionCount = yield* oralStudyReader.favoriteQuestionCount(
    userId,
    pathId,
    categoryId,
  )

  return Option.some<OralFavoritesPreview>({
    qualificationPathId: pathId,
    category: Option.flatten(category),
    favoriteQuestionCount,
    settings: oralReviewSettings(favoriteQuestionCount),
  })
})

export const getOralFavoritesSession = Effect.fn('Study.getOralFavoritesSession')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  categoryId: Option.Option<OralQuestionCategoryId>,
) {
  yield* PreparationAccess.use(access => access.require(userId, pathId, { part: oralExamAccess }))
  const oralStudyReader = yield* OralStudyReader

  return yield* oralStudyReader.unfinishedFavoritesSession(userId, pathId, categoryId)
})
