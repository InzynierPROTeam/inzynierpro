import { Array as Arr, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { SessionQuizRepository } from '../../../application/ports/SessionQuizRepository.js'
import { makeSessionQuizWriteStatements } from './SessionQuizWriteStatements.js'

export const layer = Layer.effect(
  SessionQuizRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeSessionQuizWriteStatements(sql)

    return SessionQuizRepository.of({
      create: Effect.fn('OralStudy.SqlSessionQuizRepository.create')(function* (quiz) {
        const { id } = yield* statements.addQuiz({ studySessionId: quiz.sessionId })

        const checks = quiz.checks.map((check, index) => ({
          quizId: id,
          position: index + 1,
          studySessionId: quiz.sessionId,
          sessionPosition: check.sessionPosition,
          oralRevisionId: check.oralRevisionId,
          knowledgeCheckRevisionId: check.knowledgeCheckRevisionId,
        }))

        const options = quiz.checks.flatMap((check, index) =>
          check.optionIds.map((optionId, optionIndex) => ({
            quizId: id,
            position: index + 1,
            knowledgeCheckRevisionId: check.knowledgeCheckRevisionId,
            optionPosition: optionIndex + 1,
            optionId,
          })),
        )

        if (Arr.isReadonlyArrayNonEmpty(checks)) {
          yield* statements.addChecks(checks)
        }

        if (Arr.isReadonlyArrayNonEmpty(options)) {
          yield* statements.addOptions(options)
        }
      }, InfrastructureError.wrap('SessionQuizRepository')),
      recordAnswer: Effect.fn('OralStudy.SqlSessionQuizRepository.recordAnswer')(function* (
        quizId,
        position,
        answer,
      ) {
        yield* statements.addAnswer({
          quizId,
          position,
          isCorrect: answer.isCorrect,
          answeredAt: answer.answeredAt,
        })

        const selected = answer.selectedOptionIds.map(optionId => ({ quizId, position, optionId }))

        if (Arr.isReadonlyArrayNonEmpty(selected)) {
          yield* statements.addAnswerOptions(selected)
        }
      }, InfrastructureError.wrap('SessionQuizRepository')),
    })
  }),
)
