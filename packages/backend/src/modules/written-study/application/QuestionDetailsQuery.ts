import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { QuestionNotOnPath } from '~backend/modules/learning/domain/Errors.js'
import { studyDayOf } from '~backend/modules/learning/domain/StudyDayRules.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'

export const getQuestionDetails = Effect.fn('Study.getQuestionDetails')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  questionId: WrittenQuestionId,
) {
  yield* requirePathAccess(userId, pathId, { part: writtenExamAccess })

  const studyReader = yield* StudyReader

  const details = yield* studyReader.questionDetails(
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
