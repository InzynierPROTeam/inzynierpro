import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { currentLearningRound, isNewLearningRound } from '~backend/modules/learning/public.js'

import type { OralQuestionFilter } from '../../domain/OralQuestionScopePolicy.js'
import type { SessionPreview } from '../../domain/SessionPreview.js'
import * as SessionSettingsPolicy from '../../domain/SessionSettingsPolicy.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'

type Selection = {
  readonly filter: OralQuestionFilter
  readonly districtChamberId: Option.Option<DistrictChamberId>
}

export const readSessionPreview = Effect.fn('OralStudy.SessionPreviewReading.readSessionPreview')(
  function* (
    userId: UserId,
    pathId: QualificationPathId,
    categoryId: Option.Option<OralQuestionCategoryId>,
    fromCategoryId: Option.Option<OralQuestionCategoryId>,
    { filter: { questionScope, reportedIn }, districtChamberId }: Selection,
  ) {
    const studyMaterialReader = yield* StudyMaterialReader
    const progress = yield* studyMaterialReader.learningRound(userId, pathId)
    const round = currentLearningRound(progress)

    const found = yield* Option.match(categoryId, {
      onNone: () =>
        studyMaterialReader.nextCategory(
          userId,
          pathId,
          { round, fromCategoryId, skipsStartCategory: isNewLearningRound(progress) },
          reportedIn,
        ),
      onSome: id => studyMaterialReader.category(userId, pathId, round, id, reportedIn),
    })

    if (Option.isNone(found)) {
      return Option.none<SessionPreview>()
    }

    const category = found.value

    const reportedInMyChamberQuestionCount = Option.isSome(reportedIn)
      ? Option.some(category.availableQuestionCount)
      : yield* Effect.transposeOption(
          Option.map(districtChamberId, id =>
            studyMaterialReader.category(userId, pathId, round, category.id, Option.some(id)).pipe(
              Effect.map(
                Option.match({
                  onNone: () => QuestionCount.make(0),
                  onSome: ({ availableQuestionCount }) => availableQuestionCount,
                }),
              ),
            ),
          ),
        )

    const groups = yield* studyMaterialReader.groups(userId, pathId, round, category.id, reportedIn)

    return Option.some<SessionPreview>({
      groups: groups.map(group => ({
        ...group,
        settings: SessionSettingsPolicy.oralStudySettings(group.availableQuestionCount),
      })),
      qualificationPathId: pathId,
      questionScope,
      category,
      settings: SessionSettingsPolicy.oralStudySettings(category.availableQuestionCount),
      reportedInMyChamberQuestionCount,
    })
  },
)
