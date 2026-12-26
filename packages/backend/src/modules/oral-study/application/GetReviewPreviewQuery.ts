import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { OralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option, DateTime } from 'effect'
import { studyMomentAt } from '~backend/modules/learning/public.js'
import { currentLearningRound } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import * as OralQuestionScopePolicy from '../domain/OralQuestionScopePolicy.js'
import type { ReviewPreview } from '../domain/SessionPreview.js'
import * as SessionSettingsPolicy from '../domain/SessionSettingsPolicy.js'
import { ReviewQueueReader } from './ports/ReviewQueueReader.js'
import { StudyMaterialReader } from './ports/StudyMaterialReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly categoryId: Option.Option<OralQuestionCategoryId>
  readonly questionScope: OralQuestionScope
}

export const execute = Effect.fn('OralStudy.GetReviewPreviewQuery.execute')(function* ({
  userId,
  pathId,
  categoryId,
  questionScope,
}: Input) {
  const preparationAccess = yield* PreparationAccess

  const { districtChamber } = yield* preparationAccess.require(userId, pathId, {
    part: oralExamAccess,
  })

  const { reportedIn } = yield* OralQuestionScopePolicy.oralQuestionFilter(
    questionScope,
    districtChamber,
  )

  const studyMaterialReader = yield* StudyMaterialReader
  const reviewQueueReader = yield* ReviewQueueReader
  const round = currentLearningRound(yield* studyMaterialReader.learningRound(userId, pathId))

  const category = yield* Effect.transposeOption(
    Option.map(categoryId, id =>
      studyMaterialReader.category(userId, pathId, round, id, Option.none()),
    ),
  )

  if (Option.isSome(category) && Option.isNone(category.value)) {
    return Option.none()
  }

  const moment = studyMomentAt(yield* DateTime.now)
  const queue = yield* reviewQueueReader.queue(userId, pathId, categoryId, moment, reportedIn)

  const reportedInMyChamberQuestionCount = Option.isSome(reportedIn)
    ? Option.some(queue.dueCount)
    : yield* Effect.transposeOption(
        Option.map(districtChamber, ({ id }) =>
          reviewQueueReader
            .queue(userId, pathId, categoryId, moment, Option.some(id))
            .pipe(Effect.map(({ dueCount }) => dueCount)),
        ),
      )

  return Option.some<ReviewPreview>({
    qualificationPathId: pathId,
    questionScope,
    category: Option.flatten(category),
    queue,
    settings: SessionSettingsPolicy.reviewSessionSettings(queue.dueCount),
    reportedInMyChamberQuestionCount,
  })
})
