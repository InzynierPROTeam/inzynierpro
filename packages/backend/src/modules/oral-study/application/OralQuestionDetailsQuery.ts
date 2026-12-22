import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { QuestionNotOnPath } from '~backend/modules/learning/domain/Errors.js'
import { studyDayOf } from '~backend/modules/learning/domain/StudyDayRules.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { requirePathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'

export const getOralQuestionDetails = Effect.fn('Study.getOralQuestionDetails')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  questionId: OralQuestionId,
) {
  const { districtChamber } = yield* requirePathAccess(userId, pathId, { part: oralExamAccess })
  const oralStudyReader = yield* OralStudyReader

  const details = yield* oralStudyReader.questionDetails(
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
