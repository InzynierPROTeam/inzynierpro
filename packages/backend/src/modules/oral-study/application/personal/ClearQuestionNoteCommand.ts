import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import type { QuestionNote } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import { PersonalQuestionRepository } from '../ports/PersonalQuestionRepository.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly questionId: OralQuestionId
}

export const execute = Effect.fn('OralStudy.ClearQuestionNoteCommand.execute')(function* ({
  userId,
  pathId,
  questionId,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  yield* preparationAccess.require(userId, pathId, { part: oralExamAccess })
  const personalQuestionRepository = yield* PersonalQuestionRepository

  yield* personalQuestionRepository.clearNote(userId, questionId)

  return { questionId, note: Option.none<QuestionNote>() }
})
