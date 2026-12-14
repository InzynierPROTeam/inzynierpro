import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { studyDayOf } from '~api/modules/learning/domain/study-day.rules.js'
import { toStudyReadError } from '~api/modules/written-study/application/errors.js'
import type { QuestionDetails } from '~api/modules/written-study/domain/question-details.model.js'

import {
  type answerOption,
  makeQuestionDetailsStatements,
  type QuestionDetailsRow,
} from './question-details.statements.postgres.js'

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
      now: DateTimeUtc,
    ) {
      const found = yield* statements.findDetails({
        userId,
        pathId,
        questionId,
        today: studyDayOf(now),
      })

      if (Option.isNone(found)) {
        return Option.none()
      }

      const answers = yield* statements.findAnswers(found.value.questionRevisionId)

      return Option.some(toQuestionDetails(found.value, answers))
    }, toStudyReadError),
  }
})
