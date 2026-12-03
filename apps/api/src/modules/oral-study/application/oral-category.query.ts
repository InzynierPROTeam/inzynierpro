import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { currentLearningRound } from '~api/modules/learning/domain/learning-round.rules.js'
import { OralStudyReader } from '~api/modules/oral-study/application/oral-study.reader.js'
import { OralCategoryNotOnPath } from '~api/modules/oral-study/domain/errors.js'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'

export const getOralCategory = Effect.fn('Study.getOralCategory')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  categoryId: OralQuestionCategoryId,
) {
  yield* requirePathAccess(userId, pathId, { part: oralExamAccess })
  const oralStudyReader = yield* OralStudyReader
  const round = currentLearningRound(yield* oralStudyReader.learningRound(userId, pathId))

  const category = yield* oralStudyReader.category(userId, pathId, round, categoryId, Option.none())

  if (Option.isNone(category)) {
    return yield* new OralCategoryNotOnPath()
  }

  return { category: category.value }
})
