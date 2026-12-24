import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Option } from 'effect'
import { QuestionNotOnPath, studyDayOf } from '~backend/modules/learning/public.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

export const getOralQuestionDetails = Effect.fn('Study.getOralQuestionDetails')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  questionId: OralQuestionId,
) {
  const { districtChamber } = yield* PreparationAccess.use(access =>
    access.require(userId, pathId, { part: oralExamAccess }),
  )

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
