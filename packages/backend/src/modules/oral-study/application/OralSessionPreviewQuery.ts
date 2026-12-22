import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { OralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import {
  currentLearningRound,
  isNewLearningRound,
} from '~backend/modules/learning/domain/LearningRoundRules.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import {
  type OralQuestionFilter,
  oralQuestionFilter,
} from '~backend/modules/oral-study/domain/OralQuestionScopeRules.js'
import {
  type OralSessionPreview,
  oralStudySettings,
} from '~backend/modules/oral-study/domain/OralSessionPreviewRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

export const findOralSessionPreview = Effect.fn('Study.findOralSessionPreview')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  categoryId: Option.Option<OralQuestionCategoryId>,
  fromCategoryId: Option.Option<OralQuestionCategoryId>,
  { questionScope, reportedIn }: OralQuestionFilter,
  districtChamberId: Option.Option<DistrictChamberId>,
) {
  const oralStudyReader = yield* OralStudyReader
  const progress = yield* oralStudyReader.learningRound(userId, pathId)
  const round = currentLearningRound(progress)

  const found = yield* Option.match(categoryId, {
    onNone: () =>
      oralStudyReader.nextCategory(
        userId,
        pathId,
        { round, fromCategoryId, skipsStartCategory: isNewLearningRound(progress) },
        reportedIn,
      ),
    onSome: id => oralStudyReader.category(userId, pathId, round, id, reportedIn),
  })

  if (Option.isNone(found)) {
    return Option.none<OralSessionPreview>()
  }

  const category = found.value

  const reportedInMyChamberQuestionCount = Option.isSome(reportedIn)
    ? Option.some(category.availableQuestionCount)
    : yield* Effect.transposeOption(
        Option.map(districtChamberId, id =>
          oralStudyReader.category(userId, pathId, round, category.id, Option.some(id)).pipe(
            Effect.map(reported =>
              Option.match(reported, {
                onNone: () => QuestionCount.make(0),
                onSome: ({ availableQuestionCount }) => availableQuestionCount,
              }),
            ),
          ),
        ),
      )

  return Option.some<OralSessionPreview>({
    qualificationPathId: pathId,
    questionScope,
    category,
    settings: oralStudySettings(category.availableQuestionCount),
    reportedInMyChamberQuestionCount,
  })
})

export const getOralSessionPreview = Effect.fn('Study.getOralSessionPreview')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  categoryId: Option.Option<OralQuestionCategoryId>,
  fromCategoryId: Option.Option<OralQuestionCategoryId>,
  questionScope: OralQuestionScope,
) {
  const assignment = yield* requirePathAccess(userId, pathId, { part: oralExamAccess })
  const filter = yield* oralQuestionFilter(questionScope, assignment.districtChamber)

  return yield* findOralSessionPreview(
    userId,
    pathId,
    categoryId,
    fromCategoryId,
    filter,
    Option.map(assignment.districtChamber, ({ id }) => id),
  )
})
