import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { QuestionNotOnPath, studyDayOf } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import { QuestionDetailsReader } from '../ports/QuestionDetailsReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly questionId: OralQuestionId
}

export const execute = Effect.fn('OralStudy.GetQuestionDetailsQuery.execute')(function* ({
  userId,
  pathId,
  questionId,
}: Input) {
  const preparationAccess = yield* PreparationAccess

  const { districtChamber } = yield* preparationAccess.require(userId, pathId, {
    part: oralExamAccess,
  })

  const questionDetailsReader = yield* QuestionDetailsReader

  const details = yield* questionDetailsReader.find(
    userId,
    pathId,
    questionId,
    Option.map(districtChamber, ({ id }) => id),
    studyDayOf(yield* DateTime.now),
  )

  if (Option.isNone(details)) {
    return yield* new QuestionNotOnPath()
  }

  return details.value
})
