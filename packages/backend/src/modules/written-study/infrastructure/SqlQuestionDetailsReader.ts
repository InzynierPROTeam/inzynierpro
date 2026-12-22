import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import type { StudyDay } from '~backend/modules/learning/domain/ReviewStateModel.js'
import type { QuestionDetails } from '~backend/modules/written-study/domain/QuestionDetailsModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  type answerOption,
  makeQuestionDetailsStatements,
  type QuestionDetailsRow,
} from './QuestionDetailsStatements.js'

const toQuestionDetails = (
  {
    answerCount,
    correctCount,
    hasEarlierAttempts,
    lastAnsweredAt,
    lastAnswerCorrect,
    lastAnswerAssisted,
    reviewAvailableAt,
    noteText,
    noteUpdatedAt,
    noteRefersToEarlierWording,
    ...details
  }: QuestionDetailsRow,
  answers: ReadonlyArray<typeof answerOption.Result.Type>,
): QuestionDetails => ({
  ...details,
  learning: {
    answerCount,
    correctCount,
    hasEarlierAttempts,
    lastAnswer:
      lastAnsweredAt === null || lastAnswerCorrect === null || lastAnswerAssisted === null
        ? Option.none()
        : Option.some({
            answeredAt: lastAnsweredAt,
            isCorrect: lastAnswerCorrect,
            isAssisted: lastAnswerAssisted,
          }),
    reviewAvailableAt: Option.fromNullOr(reviewAvailableAt),
  },
  answers,
  note:
    noteText === null || noteUpdatedAt === null || noteRefersToEarlierWording === null
      ? Option.none()
      : Option.some({
          text: noteText,
          updatedAt: noteUpdatedAt,
          refersToEarlierWording: noteRefersToEarlierWording,
        }),
})

export const writtenQuestionDetailsReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeQuestionDetailsStatements(sql)

  return {
    questionDetails: Effect.fn('StudyReader.questionDetails')(function* (
      userId: UserId,
      pathId: QualificationPathId,
      questionId: WrittenQuestionId,
      today: StudyDay,
    ) {
      const found = yield* statements.findDetails({
        userId,
        pathId,
        questionId,
        today,
      })

      if (Option.isNone(found)) {
        return Option.none()
      }

      const answers = yield* statements.findAnswers(found.value.questionRevisionId)

      return Option.some(toQuestionDetails(found.value, answers))
    }, InfrastructureError.wrap('StudyReader')),
  }
})
