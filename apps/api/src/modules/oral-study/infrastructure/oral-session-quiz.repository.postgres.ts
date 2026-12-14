import { Array as Arr, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { toStudyWriteError } from '~api/modules/oral-study/application/errors.js'
import { OralSessionQuizRepository } from '~api/modules/oral-study/application/oral-session-quiz.repository.js'

import { makeSessionQuizStatements } from './oral-session-quiz.statements.postgres.js'

export const OralSessionQuizRepositoryLive = Layer.effect(
  OralSessionQuizRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeSessionQuizStatements(sql)

    return OralSessionQuizRepository.of({
      createQuiz: Effect.fn('OralSessionQuizRepository.createQuiz')(function* (quiz) {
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
      }, toStudyWriteError),
      recordAnswer: Effect.fn('OralSessionQuizRepository.recordAnswer')(function* (
        quizId,
        position,
        answer,
      ) {
        yield* statements.addAnswer({
          quizId,
          position,
          isCorrect: answer.isCorrect,
          answeredAt: answer.answeredAt,
          earnedXp: answer.earnedXp,
        })

        const selected = answer.selectedOptionIds.map(optionId => ({ quizId, position, optionId }))

        if (Arr.isReadonlyArrayNonEmpty(selected)) {
          yield* statements.addAnswerOptions(selected)
        }
      }, toStudyWriteError),
      recordCheckStatistic: Effect.fn('OralSessionQuizRepository.recordCheckStatistic')(function* ({
        knowledgeCheckRevisionId,
        isCorrect,
        studyDay,
      }) {
        yield* statements.addCheckStatistic({
          knowledgeCheckRevisionId,
          studyDay,
          correctCount: isCorrect ? 1 : 0,
        })
      }, toStudyWriteError),
    })
  }),
)
