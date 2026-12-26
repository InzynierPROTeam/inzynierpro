import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { StudySessionKind } from '@inzpro/domain/modules/learning/study-session'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, type Option } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import { StudySessionReader } from '../ports/StudySessionReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly kind: StudySessionKind
  readonly categoryId: Option.Option<OralQuestionCategoryId>
}

export const execute = Effect.fn('OralStudy.GetUnfinishedSessionQuery.execute')(function* ({
  userId,
  pathId,
  kind,
  categoryId,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  yield* preparationAccess.require(userId, pathId, { part: oralExamAccess })
  const studySessionReader = yield* StudySessionReader

  return yield* studySessionReader.unfinished(userId, pathId, kind, categoryId)
})
