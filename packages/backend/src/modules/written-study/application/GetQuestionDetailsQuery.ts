import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { QuestionNotOnPath, studyDayOf } from '~backend/modules/learning/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import { QuestionDetailsReader } from './ports/QuestionDetailsReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly questionId: WrittenQuestionId
}

export const execute = Effect.fn('GetQuestionDetailsQuery.execute')(function* ({
  userId,
  pathId,
  questionId,
}: Input) {
  const preparationAccessService = yield* PreparationAccessService
  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })
  const questionDetailsReader = yield* QuestionDetailsReader

  const details = yield* questionDetailsReader.find(
    userId,
    pathId,
    questionId,
    studyDayOf(yield* DateTime.now),
  )

  if (Option.isNone(details)) {
    return yield* new QuestionNotOnPath()
  }

  return details.value
})
