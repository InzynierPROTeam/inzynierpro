import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  AttemptQuestionPosition,
  finishedAttempt,
  MockExamAttemptId,
  unfinishedAttemptStatuses,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { questionAnswers, questionRevisions } from '~backend/database/tables/learning-content.js'
import {
  examBlueprintSections,
  examBlueprintVersions,
  mockExamAttemptPauses,
  mockExamAttemptQuestions,
  mockExamAttemptSectionResults,
  mockExamAttempts,
} from '~backend/database/tables/mock-exams.js'
import { cursorQuery } from '~backend/runtime/database/CursorPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

import { attemptColumns } from './AttemptRecordStatements.js'
import { fromRetryableQuestions } from './RetryableQuestionStatements.js'

const attempts = mockExamAttempts.as('a')

const retries = mockExamAttempts.as('retry')

const attemptQuestions = mockExamAttemptQuestions.as('q')

const pauses = mockExamAttemptPauses.as('p')

const sectionResults = mockExamAttemptSectionResults.as('sr')

const versions = examBlueprintVersions.as('v')

const sections = examBlueprintSections.as('s')

const revisions = questionRevisions.as('r')

const answers = questionAnswers.as('qa')

const summaryColumns = {
  ...attemptColumns,
  ...attempts.pick(
    'earnedXp',
    'grantedBadges',
    'correctCount',
    'incorrectCount',
    'unansweredCount',
    'percent',
    'passed',
    'activeSeconds',
    'pauseCount',
    'pauseSeconds',
  ),
}

const summaryRecord = Table.select(summaryColumns)

const joinedPause = { pausedAt: Table.nullable(pauses.pausedAt), endedAt: pauses.endedAt }

const pausedSummaryRecord = Table.select({ ...summaryColumns, ...joinedPause })

const pausedDetailRecord = Table.select({
  ...summaryColumns,
  ...joinedPause,
  blueprintPassThreshold: versions.passThreshold,
  hasFinishedRetry: Table.expression(Schema.Boolean)`EXISTS (
    SELECT 1
    FROM ${retries}
    WHERE ${retries.retryOf} = ${attempts.id}
      AND ${retries.status} = ${finishedAttempt}
  )`,
})

const resultSectionRecord = Table.select({
  ...sectionResults.pick('attemptId'),
  ...sections.pick('position', 'name'),
  questionCount: sectionResults.questionCount,
  correct: sectionResults.correctCount,
})

const attemptSection = Table.select({
  ...sections.pick('position', 'name'),
  questionCount: Table.expression(QuestionCount)`COUNT(${attemptQuestions.position})::integer`,
})

const questionState = Table.select({
  ...attemptQuestions.pick('position'),
  isAnswered: Table.expression(Schema.Boolean)`${attemptQuestions.selectedAnswerId} IS NOT NULL`,
  ...attemptQuestions.pick('isFlagged'),
})

const attemptStatus = Table.select(mockExamAttempts.pick('status'))

const attemptIdentity = Table.select(attempts.pick('id'))

const reviewedPosition = Table.select({
  ...attemptQuestions.pick('position'),
  correctAnswerId: answers.id,
  explanation: revisions.explanation,
})

const retryableCount = Table.select({
  count: Table.expression(QuestionCount)`COUNT(*)::integer`,
})

const PathAttempts = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

const PathAttempt = Schema.Struct({ ...PathAttempts.fields, attemptId: MockExamAttemptId })

export type SummaryRecord = typeof summaryRecord.Result.Type

export const makeAttemptReadStatements = (sql: SqlClient.SqlClient) => {
  const attemptsWithVersion = sql`
    ${attempts}
    JOIN ${versions} ON ${versions.blueprintId} = ${attempts.blueprintId}
      AND ${versions.version} = ${attempts.blueprintVersion}
  `

  const attemptsWithPauses = sql`
    ${attemptsWithVersion}
    LEFT JOIN ${pauses} ON ${pauses.attemptId} = ${attempts.id}
  `

  return {
    findUnfinished: SqlSchema.findAll({
      Request: PathAttempts,
      Result: pausedSummaryRecord.Result,
      execute: ({ userId, pathId }) => sql`
        SELECT ${pausedSummaryRecord.columns}
        FROM ${attemptsWithPauses}
        WHERE ${attempts.userId} = ${userId}
          AND ${attempts.qualificationPathId} = ${pathId}
          AND ${attempts.status} IN ${sql.in(unfinishedAttemptStatuses)}
        ORDER BY ${pauses.pausedAt}, ${pauses.id}
      `,
    }),
    findLatest: SqlSchema.findOneOption({
      Request: PathAttempts,
      Result: attemptIdentity.Result,
      execute: ({ userId, pathId }) => sql`
        SELECT ${attemptIdentity.columns}
        FROM ${attempts}
        WHERE ${attempts.userId} = ${userId}
          AND ${attempts.qualificationPathId} = ${pathId}
        ORDER BY ${attempts.startedAt} DESC, ${attempts.id} DESC
        LIMIT 1
      `,
    }),
    findDetails: SqlSchema.findAll({
      Request: PathAttempt,
      Result: pausedDetailRecord.Result,
      execute: ({ userId, pathId, attemptId }) => sql`
        SELECT ${pausedDetailRecord.columns}
        FROM ${attemptsWithPauses}
        WHERE ${attempts.id} = ${attemptId}
          AND ${attempts.userId} = ${userId}
          AND ${attempts.qualificationPathId} = ${pathId}
        ORDER BY ${pauses.pausedAt}, ${pauses.id}
      `,
    }),
    findResultSections: SqlSchema.findAll({
      Request: Schema.NonEmptyArray(MockExamAttemptId),
      Result: resultSectionRecord.Result,
      execute: attemptIds => sql`
        SELECT ${resultSectionRecord.columns}
        FROM ${sectionResults}
        JOIN ${sections} ON ${sections.blueprintId} = ${sectionResults.blueprintId}
          AND ${sections.version} = ${sectionResults.blueprintVersion}
          AND ${sections.position} = ${sectionResults.position}
        WHERE ${sectionResults.attemptId} IN ${sql.in(attemptIds)}
        ORDER BY ${sectionResults.position}
      `,
    }),
    findSections: SqlSchema.findAll({
      Request: MockExamAttemptId,
      Result: attemptSection.Result,
      execute: attemptId => sql`
        SELECT ${attemptSection.columns}
        FROM ${attemptQuestions}
        JOIN ${sections} ON ${sections.blueprintId} = ${attemptQuestions.blueprintId}
          AND ${sections.version} = ${attemptQuestions.blueprintVersion}
          AND ${sections.position} = ${attemptQuestions.sectionPosition}
        WHERE ${attemptQuestions.attemptId} = ${attemptId}
        GROUP BY ${sections.position}, ${sections.name}
        ORDER BY ${sections.position}
      `,
    }),
    findQuestionStates: SqlSchema.findAll({
      Request: MockExamAttemptId,
      Result: questionState.Result,
      execute: attemptId => sql`
        SELECT ${questionState.columns}
        FROM ${attemptQuestions}
        WHERE ${attemptQuestions.attemptId} = ${attemptId}
        ORDER BY ${attemptQuestions.position}
      `,
    }),
    findStatus: SqlSchema.findOneOption({
      Request: PathAttempt,
      Result: attemptStatus.Result,
      execute: ({ userId, pathId, attemptId }) => sql`
        SELECT ${attemptStatus.columns}
        FROM ${mockExamAttempts}
        WHERE ${mockExamAttempts.id} = ${attemptId}
          AND ${mockExamAttempts.userId} = ${userId}
          AND ${mockExamAttempts.qualificationPathId} = ${pathId}
      `,
    }),
    countRetryable: SqlSchema.findOne({
      Request: MockExamAttemptId,
      Result: retryableCount.Result,
      execute: attemptId => sql`
        SELECT ${retryableCount.columns}
        ${fromRetryableQuestions(sql, attemptId)}
      `,
    }),
    paginateHistory: cursorQuery(sql, {
      Request: PathAttempts,
      Result: summaryRecord.Result,
      key: Schema.Struct({ startedAt: DateTimeUtc, id: MockExamAttemptId }),
      order: [
        ['startedAt', attempts.startedAt, 'desc'],
        ['id', attempts.id, 'desc'],
      ],
      rows: ({ userId, pathId }, window) => sql`
        SELECT ${summaryRecord.columns}
        FROM ${attemptsWithVersion}
        WHERE ${attempts.userId} = ${userId}
          AND ${attempts.qualificationPathId} = ${pathId}
          AND ${attempts.status} = ${finishedAttempt}
          AND ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
    paginateReview: cursorQuery(sql, {
      Request: PathAttempt,
      Result: reviewedPosition.Result,
      key: Schema.Struct({ position: AttemptQuestionPosition }),
      order: [['position', attemptQuestions.position, 'asc']],
      rows: ({ userId, pathId, attemptId }, window) => sql`
        SELECT ${reviewedPosition.columns}
        FROM ${attempts}
        JOIN ${attemptQuestions} ON ${attemptQuestions.attemptId} = ${attempts.id}
        JOIN ${revisions} ON ${revisions.id} = ${attemptQuestions.questionRevisionId}
        JOIN ${answers} ON ${answers.questionRevisionId} = ${revisions.id}
          AND ${answers.isCorrect}
        WHERE ${attempts.id} = ${attemptId}
          AND ${attempts.userId} = ${userId}
          AND ${attempts.qualificationPathId} = ${pathId}
          AND ${attempts.status} = ${finishedAttempt}
          AND ${window.after}
        ORDER BY ${window.orderBy}
        LIMIT ${window.limit}
      `,
    }),
  }
}
