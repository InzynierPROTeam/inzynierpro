import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeStatisticsStatements } from './StatisticsStatements.js'

export const writtenStatisticsReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeStatisticsStatements(sql)

  return {
    questionStatistics: Effect.fn('StudyReader.questionStatistics')(
      (questionRevisionId: QuestionRevisionId) =>
        statements.findQuestionStatistics(questionRevisionId),
      InfrastructureError.wrap('StudyReader'),
    ),
    answerOptionStatistics: Effect.fn('StudyReader.answerOptionStatistics')(
      (questionRevisionId: QuestionRevisionId) =>
        statements.findAnswerOptionStatistics(questionRevisionId),
      InfrastructureError.wrap('StudyReader'),
    ),
  }
})
