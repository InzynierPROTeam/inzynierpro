import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { OralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import * as OralQuestionScopePolicy from '../../domain/OralQuestionScopePolicy.js'
import { readSessionPreview } from './SessionPreviewReading.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly categoryId: Option.Option<OralQuestionCategoryId>
  readonly fromCategoryId: Option.Option<OralQuestionCategoryId>
  readonly questionScope: OralQuestionScope
}

export const execute = Effect.fn('OralStudy.GetSessionPreviewQuery.execute')(function* ({
  userId,
  pathId,
  categoryId,
  fromCategoryId,
  questionScope,
}: Input) {
  const preparationAccess = yield* PreparationAccess

  const { districtChamber } = yield* preparationAccess.require(userId, pathId, {
    part: oralExamAccess,
  })

  return yield* readSessionPreview(userId, pathId, categoryId, fromCategoryId, {
    filter: yield* OralQuestionScopePolicy.oralQuestionFilter(questionScope, districtChamber),
    districtChamberId: Option.map(districtChamber, ({ id }) => id),
  })
})
