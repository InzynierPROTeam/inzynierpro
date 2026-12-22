import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  AttemptQuestionPosition,
  finishedAttempt,
  MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { questionAnswers, questionRevisions } from '~backend/database/tables/learning-content.js'
import {
  examBlueprintSections,
  examBlueprintVersions,
  mockExamAttemptAnswerOptions,
  mockExamAttemptPauses,
  mockExamAttemptQuestions,
  mockExamAttemptSectionResults,
  mockExamAttempts,
} from '~backend/database/tables/mock-exams.js'

import { attemptColumns } from './AttemptRecordStatements.js'
import {
  currentRevisions,
  fromRetryableQuestions,
  retriedQuestions,
} from './RetryableQuestionStatements.js'

const attempts = mockExamAttempts.as('a')

const retries = mockExamAttempts.as('retry')

const attemptQuestions = mockExamAttemptQuestions.as('q')

const versions = examBlueprintVersions.as('v')

const sections = examBlueprintSections.as('s')

const revisions = questionRevisions.as('r')

const answers = questionAnswers.as('qa')

const attemptRecord = Table.select(attemptColumns)

const createdAttempt = Table.select(mockExamAttempts.pick('id'))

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
  questionRevisionId: currentRevisions.id,
})

const PathAttempts = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

export const makeAttemptStatements = (sql: SqlClient.SqlClient) => ({
  lockAttempt: SqlSchema.findOneOption({
    Request: Schema.Struct({
      userId: UserId,
      attemptId: MockExamAttemptId,
      pathId: Schema.NullOr(QualificationPathId),
    }),
    Result: attemptRecord.Result,
    execute: ({ userId, attemptId, pathId }) => sql`
      SELECT ${attemptRecord.columns}
      FROM ${attempts}
      JOIN ${versions} ON ${versions.blueprintId} = ${attempts.blueprintId}
        AND ${versions.version} = ${attempts.blueprintVersion}
      WHERE ${attempts.id} = ${attemptId}
        AND ${attempts.userId} = ${userId}
        AND (${pathId}::uuid IS NULL OR ${attempts.qualificationPathId} = ${pathId})
      FOR UPDATE OF a
    `,
  }),
  add: SqlSchema.findOne({
    Request: mockExamAttempts.insertSchema(
      'userId',
      'qualificationPathId',
      'blueprintId',
      'blueprintVersion',
      'userExamGoalVersion',
      'retryOf',
      'status',
      'startedAt',
    ),
    Result: createdAttempt.Result,
    execute: values => sql`
      INSERT INTO ${mockExamAttempts} ${sql.insert(values)}
      RETURNING ${mockExamAttempts.id}
    `,
  }),
  addQuestions: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      mockExamAttemptQuestions.insertSchema(
        'attemptId',
        'position',
        'blueprintId',
        'blueprintVersion',
        'sectionPosition',
        'questionId',
        'questionRevisionId',
        'version',
      ),
    ),
    execute: rows => sql`INSERT INTO ${mockExamAttemptQuestions} ${sql.insert(rows)}`,
  }),
  addAnswerOptions: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      mockExamAttemptAnswerOptions.insertSchema(
        'attemptId',
        'position',
        'questionRevisionId',
        'optionPosition',
        'questionAnswerId',
      ),
    ),
    execute: rows => sql`INSERT INTO ${mockExamAttemptAnswerOptions} ${sql.insert(rows)}`,
  }),
  saveQuestion: SqlSchema.void({
    Request: Schema.Struct({
      attemptId: MockExamAttemptId,
      position: AttemptQuestionPosition,
      ...mockExamAttemptQuestions.updateSchema(
        'selectedAnswerId',
        'answeredAt',
        'isFlagged',
        'version',
      ).fields,
    }),
    execute: ({ attemptId, position, ...changes }) => sql`
      UPDATE ${mockExamAttemptQuestions}
      SET ${sql.update(changes)}
      WHERE ${mockExamAttemptQuestions.attemptId} = ${attemptId}
        AND ${mockExamAttemptQuestions.position} = ${position}
    `,
  }),
  changeStatus: SqlSchema.void({
    Request: Schema.Struct({
      id: MockExamAttemptId,
      ...mockExamAttempts.updateSchema('status').fields,
    }),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${mockExamAttempts}
      SET ${sql.update(changes)}
      WHERE ${mockExamAttempts.id} = ${id}
    `,
  }),
  addPause: SqlSchema.void({
    Request: mockExamAttemptPauses.insertSchema('attemptId', 'pausedAt'),
    execute: values => sql`INSERT INTO ${mockExamAttemptPauses} ${sql.insert(values)}`,
  }),
  endOpenPause: SqlSchema.void({
    Request: Schema.Struct({ attemptId: MockExamAttemptId, endedAt: DateTimeUtc }),
    execute: ({ attemptId, endedAt }) => sql`
      UPDATE ${mockExamAttemptPauses}
      SET ${Table.names(mockExamAttemptPauses.endedAt)} = ${endedAt}
      WHERE ${mockExamAttemptPauses.attemptId} = ${attemptId}
        AND ${mockExamAttemptPauses.endedAt} IS NULL
    `,
  }),
  abandon: SqlSchema.void({
    Request: Schema.Struct({
      id: MockExamAttemptId,
      ...mockExamAttempts.updateSchema('status', 'finishedAt', 'pauseCount', 'pauseSeconds').fields,
    }),
    execute: ({ id, ...changes }) => sql`
      UPDATE ${mockExamAttempts}
      SET ${sql.update(changes)}
      WHERE ${mockExamAttempts.id} = ${id}
    `,
  }),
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
  deletePathAttempts: SqlSchema.void({
    Request: PathAttempts,
    execute: ({ userId, pathId }) => sql`
      DELETE FROM ${mockExamAttempts}
      WHERE ${mockExamAttempts.userId} = ${userId}
        AND ${mockExamAttempts.qualificationPathId} = ${pathId}
    `,
  }),
})
