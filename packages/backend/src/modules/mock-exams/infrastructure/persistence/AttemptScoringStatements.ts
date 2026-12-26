import { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { questionAnswers, questionRevisions } from '~backend/database/tables/learning-content.js'
import {
  examBlueprintSections,
  examBlueprintVersions,
  mockExamAttemptQuestions,
  mockExamAttemptSectionResults,
  mockExamAttempts,
} from '~backend/database/tables/mock-exams.js'
import * as Table from '~backend/runtime/database/Table.js'

import { PathAttempts } from './AttemptRecordStatements.js'

const attempts = mockExamAttempts.as('a')

const attemptQuestions = mockExamAttemptQuestions.as('q')

const versions = examBlueprintVersions.as('v')

const sections = examBlueprintSections.as('s')

const revisions = questionRevisions.as('r')

const answers = questionAnswers.as('qa')

const passedExams = Table.select({
  count: Table.expression(Schema.Int)`COUNT(*)::integer`,
})

const sheetSection = Table.select({
  ...sections.pick('position', 'name'),
  blueprintPassThreshold: versions.passThreshold,
})

const frozenQuestion = Table.select({
  ...attemptQuestions.pick('position'),
  section: attemptQuestions.sectionPosition,
  ...attemptQuestions.pick('questionId', 'questionRevisionId'),
  isWithdrawn: Table.expression(Schema.Boolean)`${attemptQuestions.scoredWithdrawn} IS TRUE`,
  ...attemptQuestions.pick('selectedAnswerId', 'answeredAt'),
  isCorrect: Table.nullable(answers.isCorrect),
})

export const makeAttemptScoringStatements = (sql: SqlClient.SqlClient) => ({
  scoreWithdrawnQuestions: SqlSchema.void({
    Request: MockExamAttemptId,
    execute: attemptId => sql`
      UPDATE ${attemptQuestions}
      SET ${Table.names(attemptQuestions.scoredWithdrawn)} = ${revisions.withdrawnAt} IS NOT NULL
      FROM ${revisions}
      WHERE ${attemptQuestions.attemptId} = ${attemptId}
        AND ${revisions.id} = ${attemptQuestions.questionRevisionId}
    `,
  }),
  findSheetSections: SqlSchema.findNonEmpty({
    Request: MockExamAttemptId,
    Result: sheetSection.Result,
    execute: attemptId => sql`
      SELECT ${sheetSection.columns}
      FROM ${attempts}
      JOIN ${versions} ON ${versions.blueprintId} = ${attempts.blueprintId}
        AND ${versions.version} = ${attempts.blueprintVersion}
      JOIN ${sections} ON ${sections.blueprintId} = ${versions.blueprintId}
        AND ${sections.version} = ${versions.version}
      WHERE ${attempts.id} = ${attemptId}
        AND EXISTS (
          SELECT 1
          FROM ${attemptQuestions}
          WHERE ${attemptQuestions.attemptId} = ${attempts.id}
            AND ${attemptQuestions.sectionPosition} = ${sections.position}
        )
      ORDER BY ${sections.position}
    `,
  }),
  findFrozenQuestions: SqlSchema.findAll({
    Request: MockExamAttemptId,
    Result: frozenQuestion.Result,
    execute: attemptId => sql`
      SELECT ${frozenQuestion.columns}
      FROM ${attemptQuestions}
      LEFT JOIN ${answers} ON ${answers.id} = ${attemptQuestions.selectedAnswerId}
      WHERE ${attemptQuestions.attemptId} = ${attemptId}
      ORDER BY ${attemptQuestions.position}
    `,
  }),
  finish: SqlSchema.void({
    Request: Schema.Struct({
      id: MockExamAttemptId,
      ...mockExamAttempts.updateSchema(
        'status',
        'earnedXp',
        'endReason',
        'finishedAt',
        'correctCount',
        'incorrectCount',
        'unansweredCount',
        'percent',
        'passed',
        'activeSeconds',
        'pauseCount',
        'pauseSeconds',
        'grantedBadges',
      ).fields,
    }),
    execute: ({ id, earnedXp, endReason, ...changes }) => sql`
      UPDATE ${mockExamAttempts}
      SET ${Table.names(mockExamAttempts.earnedXp)} = ${earnedXp},
        ${Table.names(mockExamAttempts.endReason)} = ${endReason},
        ${sql.update(changes)}
      WHERE ${mockExamAttempts.id} = ${id}
    `,
  }),
  addSectionResults: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      mockExamAttemptSectionResults.insertSchema(
        'attemptId',
        'blueprintId',
        'blueprintVersion',
        'position',
        'questionCount',
        'correctCount',
      ),
    ),
    execute: rows => sql`INSERT INTO ${mockExamAttemptSectionResults} ${sql.insert(rows)}`,
  }),
  countPassedFullExams: SqlSchema.findOne({
    Request: PathAttempts,
    Result: passedExams.Result,
    execute: ({ userId, pathId }) => sql`
      SELECT ${passedExams.columns}
      FROM ${attempts}
      WHERE ${attempts.userId} = ${userId}
        AND ${attempts.qualificationPathId} = ${pathId}
        AND ${attempts.retryOf} IS NULL
        AND ${attempts.passed} IS TRUE
    `,
  }),
})
