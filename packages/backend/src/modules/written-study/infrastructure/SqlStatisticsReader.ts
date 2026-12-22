import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'
import { toStudyReadError } from '~api/modules/written-study/application/errors.js'

import { makeStatisticsStatements } from './statistics.statements.postgres.js'

export const writtenStatisticsReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeStatisticsStatements(sql)

  return {
    questionStatistics: Effect.fn('StudyReader.questionStatistics')(
      (questionRevisionId: QuestionRevisionId) =>
        statements.findQuestionStatistics(questionRevisionId),
      toStudyReadError,
    ),
    answerOptionStatistics: Effect.fn('StudyReader.answerOptionStatistics')(
      (questionRevisionId: QuestionRevisionId) =>
        statements.findAnswerOptionStatistics(questionRevisionId),
      toStudyReadError,
    ),
  }
})
