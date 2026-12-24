import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import type { QuestionNote } from '~backend/modules/learning/public.js'
import { OralStudyRepository } from '~backend/modules/oral-study/application/OralStudyRepository.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

export const clearOralQuestionNote = Effect.fn('Study.clearOralQuestionNote')(function* (
  userId: UserId,
  pathId: QualificationPathId,
  questionId: OralQuestionId,
) {
  yield* PreparationAccess.use(access => access.require(userId, pathId, { part: oralExamAccess }))
  const oralStudyRepository = yield* OralStudyRepository

  yield* oralStudyRepository.clearNote(userId, questionId)

  return { questionId, note: Option.none<QuestionNote>() }
})
