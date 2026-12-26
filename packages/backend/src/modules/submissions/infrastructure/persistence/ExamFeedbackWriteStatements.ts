import { UserId } from '@inzpro/domain/modules/identity/user'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { examFeedback } from '~backend/database/tables/submissions.js'
import * as Table from '~backend/runtime/database/Table.js'

import { examFeedbackRecord } from './ExamFeedbackReadStatements.js'

const excluded = examFeedback.as('excluded')

const uniqueFeedback = Table.names(
  examFeedback.userId,
  examFeedback.qualificationPathId,
  examFeedback.examSessionId,
  examFeedback.examPart,
)

export const makeExamFeedbackWriteStatements = (sql: SqlClient.SqlClient) => ({
  saveAnswers: SqlSchema.findOne({
    Request: examFeedback.insertSchema(
      'userId',
      'qualificationPathId',
      'examSessionId',
      'examPart',
      'declaredResult',
      'difficulty',
      'usefulness',
      'npsScore',
      'opinion',
      'opinionQuoteConsent',
      'suggestions',
      'nextStep',
      'completedAt',
    ),
    Result: examFeedbackRecord.Result,
    execute: values => sql`
      INSERT INTO ${examFeedback} ${sql.insert(values)}
      ON CONFLICT (${uniqueFeedback}) DO UPDATE
      SET ${Table.assignExcluded(
        examFeedback.declaredResult,
        examFeedback.difficulty,
        examFeedback.usefulness,
        examFeedback.npsScore,
        examFeedback.opinion,
        examFeedback.opinionQuoteConsent,
        examFeedback.suggestions,
        examFeedback.nextStep,
      )},
        ${Table.names(examFeedback.completedAt)} = COALESCE(${examFeedback.completedAt}, ${excluded.completedAt})
      RETURNING ${examFeedbackRecord.columns}
    `,
  }),
  dismiss: SqlSchema.findOne({
    Request: examFeedback.insertSchema(
      'userId',
      'qualificationPathId',
      'examSessionId',
      'examPart',
      'dismissedAt',
    ),
    Result: examFeedbackRecord.Result,
    execute: values => sql`
      INSERT INTO ${examFeedback} ${sql.insert(values)}
      ON CONFLICT (${uniqueFeedback}) DO UPDATE
      SET ${Table.names(examFeedback.dismissedAt)} = COALESCE(${examFeedback.dismissedAt}, ${excluded.dismissedAt})
      RETURNING ${examFeedbackRecord.columns}
    `,
  }),
  deleteByUser: SqlSchema.void({
    Request: UserId,
    execute: userId => sql`
      DELETE FROM ${examFeedback}
      WHERE ${examFeedback.userId} = ${userId}
    `,
  }),
})
