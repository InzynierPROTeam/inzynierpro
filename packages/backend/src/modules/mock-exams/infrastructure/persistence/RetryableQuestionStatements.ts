import type { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { SqlClient } from 'effect/sql'
import {
  pathQuestions,
  questionAnswers,
  questionRevisions,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import { mockExamAttemptQuestions, mockExamAttempts } from '~backend/database/tables/mock-exams.js'

const attempts = mockExamAttempts.as('a')

export const retriedQuestions = mockExamAttemptQuestions.as('q')

const questions = writtenQuestions.as('w')

export const currentRevisions = questionRevisions.as('r')

const answers = questionAnswers.as('qa')

const paths = pathQuestions.as('pq')

export const fromRetryableQuestions = (
  sql: SqlClient.SqlClient,
  attemptId: typeof MockExamAttemptId.Encoded,
) => sql`
  FROM ${attempts}
  JOIN ${retriedQuestions} ON ${retriedQuestions.attemptId} = ${attempts.id}
  JOIN ${questions} ON ${questions.id} = ${retriedQuestions.questionId}
  JOIN ${currentRevisions} ON ${currentRevisions.id} = ${questions.currentRevisionId}
  LEFT JOIN ${answers} ON ${answers.id} = ${retriedQuestions.selectedAnswerId}
  WHERE ${attempts.id} = ${attemptId}
    AND ${retriedQuestions.scoredWithdrawn} IS NOT TRUE
    AND ${currentRevisions.publishedAt} IS NOT NULL
    AND ${currentRevisions.withdrawnAt} IS NULL
    AND ${answers.isCorrect} IS NOT TRUE
    AND EXISTS (
      SELECT 1
      FROM ${paths}
      WHERE ${paths.qualificationPathId} = ${attempts.qualificationPathId}
        AND ${paths.questionId} = ${questions.id}
    )
`
