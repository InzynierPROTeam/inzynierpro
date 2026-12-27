import {
  finishedAttempt,
  MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  availableWrittenQuestions,
  questionAnswers,
} from '~backend/database/tables/learning-content.js'
import {
  examBlueprintVersions,
  mockExamAttemptQuestions,
  mockExamAttempts,
} from '~backend/database/tables/mock-exams.js'
import * as Table from '~backend/runtime/database/Table.js'

import { PathAttempts } from './AttemptRecordStatements.js'

const attempts = mockExamAttempts.as('a')

const retries = mockExamAttempts.as('retry')

const versions = examBlueprintVersions.as('v')

const retriedQuestions = mockExamAttemptQuestions.as('q')

const available = availableWrittenQuestions.as('aq')

const answers = questionAnswers.as('qa')

const retrySource = Table.select({
  ...attempts.pick('blueprintId', 'blueprintVersion', 'passed'),
  durationMinutes: versions.durationMinutes,
  isFinished: Table.expression(Schema.Boolean)`${attempts.status} = ${finishedAttempt}`,
  isRetry: Table.expression(Schema.Boolean)`${attempts.retryOf} IS NOT NULL`,
  hasFinishedRetry: Table.expression(Schema.Boolean)`EXISTS (
    SELECT 1
    FROM ${retries}
    WHERE ${retries.retryOf} = ${attempts.id}
      AND ${retries.status} = ${finishedAttempt}
  )`,
})

const retryableQuestion = Table.select({
  section: retriedQuestions.sectionPosition,
  ...retriedQuestions.pick('questionId'),
  questionRevisionId: available.revisionId,
})

export const fromRetryableQuestions = (
  sql: SqlClient.SqlClient,
  attemptId: typeof MockExamAttemptId.Encoded,
) => sql`
  FROM ${attempts}
  JOIN ${retriedQuestions} ON ${retriedQuestions.attemptId} = ${attempts.id}
  JOIN ${available} ON ${available.qualificationPathId} = ${attempts.qualificationPathId}
    AND ${available.questionId} = ${retriedQuestions.questionId}
    AND ${available.documentId} IN (SELECT document_id FROM learner_scope_documents(${attempts.userId}, ${attempts.qualificationPathId}))
  LEFT JOIN ${answers} ON ${answers.id} = ${retriedQuestions.selectedAnswerId}
  WHERE ${attempts.id} = ${attemptId}
    AND ${retriedQuestions.scoredWithdrawn} IS NOT TRUE
    AND ${answers.isCorrect} IS NOT TRUE
`

export const makeRetryableQuestionStatements = (sql: SqlClient.SqlClient) => ({
  findRetrySource: SqlSchema.findOneOption({
    Request: Schema.Struct({ ...PathAttempts.fields, attemptId: MockExamAttemptId }),
    Result: retrySource.Result,
    execute: ({ userId, pathId, attemptId }) => sql`
      SELECT ${retrySource.columns}
      FROM ${attempts}
      JOIN ${versions} ON ${versions.blueprintId} = ${attempts.blueprintId}
        AND ${versions.version} = ${attempts.blueprintVersion}
      WHERE ${attempts.id} = ${attemptId}
        AND ${attempts.userId} = ${userId}
        AND ${attempts.qualificationPathId} = ${pathId}
    `,
  }),
  findRetryableQuestions: SqlSchema.findAll({
    Request: MockExamAttemptId,
    Result: retryableQuestion.Result,
    execute: attemptId => sql`
      SELECT ${retryableQuestion.columns}
      ${fromRetryableQuestions(sql, attemptId)}
      ORDER BY ${retriedQuestions.position}
    `,
  }),
})
