import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { OralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { currentLearningRound } from '~backend/modules/learning/domain/LearningRoundRules.js'
import { studyMomentAt } from '~backend/modules/learning/domain/StudyDayRules.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import {
  type OralQuestionFilter,
  oralQuestionFilter,
} from '~backend/modules/oral-study/domain/OralQuestionScopeRules.js'
import type { OralReviewPreview } from '~backend/modules/oral-study/domain/OralReviewSessionModel.js'
import { oralReviewSettings } from '~backend/modules/oral-study/domain/OralReviewSessionRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

export const findOralReviewPreview = Effect.fn('Study.findOralReviewPreview')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  categoryId: Option.Option<OralQuestionCategoryId>,
  { questionScope, reportedIn }: OralQuestionFilter,
  districtChamberId: Option.Option<DistrictChamberId>,
) {
  const oralStudyReader = yield* OralStudyReader
  const round = currentLearningRound(yield* oralStudyReader.learningRound(userId, pathId))

  const category = yield* Effect.transposeOption(
    Option.map(categoryId, id =>
      oralStudyReader.category(userId, pathId, round, id, Option.none()),
    ),
  )

  if (Option.isSome(category) && Option.isNone(category.value)) {
    return Option.none()
  }

  const moment = studyMomentAt(yield* DateTime.now)
  const queue = yield* oralStudyReader.reviewQueue(userId, pathId, categoryId, moment, reportedIn)

  const reportedInMyChamberQuestionCount = Option.isSome(reportedIn)
    ? Option.some(queue.dueCount)
    : yield* Effect.transposeOption(
        Option.map(districtChamberId, id =>
          oralStudyReader
            .reviewQueue(userId, pathId, categoryId, moment, Option.some(id))
            .pipe(Effect.map(({ dueCount }) => dueCount)),
        ),
      )

  return Option.some<OralReviewPreview>({
    qualificationPathId: pathId,
    questionScope,
    category: Option.flatten(category),
    queue,
    settings: oralReviewSettings(queue.dueCount),
    reportedInMyChamberQuestionCount,
  })
})

export const getOralReviewPreview = Effect.fn('Study.getOralReviewPreview')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  categoryId: Option.Option<OralQuestionCategoryId>,
  questionScope: OralQuestionScope,
) {
  const assignment = yield* requirePathAccess(userId, pathId, { part: oralExamAccess })
  const filter = yield* oralQuestionFilter(questionScope, assignment.districtChamber)

  return yield* findOralReviewPreview(
    userId,
    pathId,
    categoryId,
    filter,
    Option.map(assignment.districtChamber, ({ id }) => id),
  )
})

export const getOralReviewSession = Effect.fn('Study.getOralReviewSession')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  categoryId: Option.Option<OralQuestionCategoryId>,
) {
  yield* requirePathAccess(userId, pathId, { part: oralExamAccess })
  const oralStudyReader = yield* OralStudyReader

  return yield* oralStudyReader.unfinishedReviewSession(userId, pathId, categoryId)
})
