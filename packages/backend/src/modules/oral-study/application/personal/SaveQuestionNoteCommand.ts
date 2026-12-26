import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { QuestionNotOnPath } from '~backend/modules/learning/public.js'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import { PersonalQuestionRepository } from '../ports/PersonalQuestionRepository.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly questionId: OralQuestionId
  readonly text: QuestionNoteText
}

export const execute = Effect.fn('OralStudy.SaveQuestionNoteCommand.execute')(function* ({
  userId,
  pathId,
  questionId,
  text,
}: Input) {
  const preparationAccess = yield* PreparationAccess
  yield* preparationAccess.require(userId, pathId, { part: oralExamAccess })
  const studyMaterialReader = yield* StudyMaterialReader
  const personalQuestionRepository = yield* PersonalQuestionRepository

  if (!(yield* studyMaterialReader.isPathQuestion(pathId, questionId))) {
    return yield* new QuestionNotOnPath()
  }

  const note = yield* personalQuestionRepository.saveNote(userId, questionId, text)

  return { questionId, note: Option.some(note) }
})
