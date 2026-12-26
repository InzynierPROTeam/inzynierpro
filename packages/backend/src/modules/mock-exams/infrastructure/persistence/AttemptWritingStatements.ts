import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  AttemptQuestionPosition,
  MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  examBlueprintVersions,
  mockExamAttemptAnswerOptions,
  mockExamAttemptPauses,
  mockExamAttemptQuestions,
  mockExamAttempts,
} from '~backend/database/tables/mock-exams.js'
import * as Table from '~backend/runtime/database/Table.js'

import { attemptColumns, PathAttempts } from './AttemptRecordStatements.js'

const attempts = mockExamAttempts.as('a')

const versions = examBlueprintVersions.as('v')

const attemptRecord = Table.select(attemptColumns)

const createdAttempt = Table.select(mockExamAttempts.pick('id'))

export const makeAttemptWritingStatements = (sql: SqlClient.SqlClient) => ({
  lockAttempt: SqlSchema.findOneOption({
    Request: Schema.Struct({
      userId: UserId,
      attemptId: MockExamAttemptId,
      pathId: QualificationPathId,
    }),
    Result: attemptRecord.Result,
    execute: ({ userId, attemptId, pathId }) => sql`
      SELECT ${attemptRecord.columns}
      FROM ${attempts}
      JOIN ${versions} ON ${versions.blueprintId} = ${attempts.blueprintId}
        AND ${versions.version} = ${attempts.blueprintVersion}
      WHERE ${attempts.id} = ${attemptId}
        AND ${attempts.userId} = ${userId}
        AND ${attempts.qualificationPathId} = ${pathId}
      FOR NO KEY UPDATE OF a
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
  deletePathAttempts: SqlSchema.void({
    Request: PathAttempts,
    execute: ({ userId, pathId }) => sql`
      DELETE FROM ${mockExamAttempts}
      WHERE ${mockExamAttempts.userId} = ${userId}
        AND ${mockExamAttempts.qualificationPathId} = ${pathId}
    `,
  }),
})
