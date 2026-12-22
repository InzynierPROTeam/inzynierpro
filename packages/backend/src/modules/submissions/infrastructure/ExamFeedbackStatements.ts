import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { examPartValues } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { examFeedback } from '~backend/database/tables/submissions.js'
import type { ExamFeedbackRecord } from '~backend/modules/submissions/domain/ExamFeedbackModel.js'

const examFeedbackRecord = Table.select({
  ...examFeedback.pick(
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
  ),
  isCompleted: Table.expression(Schema.Boolean)`${examFeedback.completedAt} IS NOT NULL`,
  isDismissed: Table.expression(Schema.Boolean)`${examFeedback.dismissedAt} IS NOT NULL`,
})

export const toExamFeedback = ({
  examSessionId,
  examPart,
  nextStep,
  isCompleted,
  isDismissed,
  ...answers
}: typeof examFeedbackRecord.Result.Type): ExamFeedbackRecord => ({
  examSessionId,
  examPart,
  answers,
  nextStep,
  isCompleted,
  isDismissed,
})

const excluded = examFeedback.as('excluded')

const uniqueFeedback = Table.names(
  examFeedback.userId,
  examFeedback.qualificationPathId,
  examFeedback.examSessionId,
  examFeedback.examPart,
)

export const makeExamFeedbackStatements = (sql: SqlClient.SqlClient) => ({
  find: SqlSchema.findAll({
    Request: Schema.Struct({
      userId: UserId,
      pathId: QualificationPathId,
      examSessionId: ExamSessionId,
    }),
    Result: examFeedbackRecord.Result,
    execute: ({ userId, pathId, examSessionId }) => sql`
      SELECT ${examFeedbackRecord.columns}
      FROM ${examFeedback}
      WHERE ${examFeedback.userId} = ${userId}
        AND ${examFeedback.qualificationPathId} = ${pathId}
        AND ${examFeedback.examSessionId} = ${examSessionId}
      LIMIT ${examPartValues.length}
    `,
  }),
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
