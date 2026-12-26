import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { examPartValues } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { examFeedback } from '~backend/database/tables/submissions.js'
import * as Table from '~backend/runtime/database/Table.js'

import type { ExamFeedbackRecord } from '../../domain/ExamFeedback.js'

export const examFeedbackRecord = Table.select({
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

export const makeExamFeedbackReadStatements = (sql: SqlClient.SqlClient) => ({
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
})
