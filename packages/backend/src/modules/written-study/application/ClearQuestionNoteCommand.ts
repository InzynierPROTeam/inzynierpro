import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import type { QuestionNote } from '~backend/modules/learning/public.js'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import { PersonalQuestionRepository } from './ports/PersonalQuestionRepository.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
  readonly questionId: WrittenQuestionId
}

export const execute = Effect.fn('ClearQuestionNoteCommand.execute')(function* ({
  userId,
  pathId,
  questionId,
}: Input) {
  const preparationAccessService = yield* PreparationAccessService
  yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })
  const personalQuestionRepository = yield* PersonalQuestionRepository

  yield* personalQuestionRepository.clearNote(userId, questionId)

  return { questionId, note: Option.none<QuestionNote>() }
})
