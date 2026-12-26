import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { QuestionDetailsReader } from '../../../application/ports/QuestionDetailsReader.js'
import { makeQuestionDetailsStatements } from './QuestionDetailsStatements.js'

export const layer = Layer.effect(
  QuestionDetailsReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeQuestionDetailsStatements(sql)

    return QuestionDetailsReader.of({
      find: Effect.fn('WrittenStudy.SqlQuestionDetailsReader.find')(function* (
        userId,
        pathId,
        questionId,
        today,
      ) {
        const found = yield* statements.findDetails({ userId, pathId, questionId, today })

        if (Option.isNone(found)) {
          return Option.none()
        }

        const {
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
        } = found.value

        return Option.some({
          ...details,
          answers: yield* statements.findAnswers(details.questionRevisionId),
          learning: {
            answerCount,
            correctCount,
            hasEarlierAttempts,
            lastAnswer: Option.all({
              answeredAt: Option.fromNullOr(lastAnsweredAt),
              isCorrect: Option.fromNullOr(lastAnswerCorrect),
              isAssisted: Option.fromNullOr(lastAnswerAssisted),
            }),
            reviewAvailableAt: Option.fromNullOr(reviewAvailableAt),
          },
          note: Option.all({
            text: Option.fromNullOr(noteText),
            updatedAt: Option.fromNullOr(noteUpdatedAt),
            refersToEarlierWording: Option.fromNullOr(noteRefersToEarlierWording),
          }),
        })
      }, InfrastructureError.wrap('QuestionDetailsReader')),
    })
  }),
)
