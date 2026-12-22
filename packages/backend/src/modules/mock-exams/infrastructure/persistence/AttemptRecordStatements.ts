import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import {
  AttemptQuestionPosition,
  MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Array as Arr, Duration, Option, Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import { questionAnswers, questionRevisions } from '~backend/database/tables/learning-content.js'
import {
  examBlueprintVersions,
  mockExamAttemptAnswerOptions,
  mockExamAttemptPauses,
  mockExamAttemptQuestions,
  mockExamAttempts,
} from '~backend/database/tables/mock-exams.js'

import type { AttemptQuestion } from '../../domain/AttemptQuestion.js'
import { MockExamAttempt } from '../../domain/MockExamAttempt.js'

const attempts = mockExamAttempts.as('a')

const versions = examBlueprintVersions.as('v')

const questions = mockExamAttemptQuestions.as('q')

const options = mockExamAttemptAnswerOptions.as('o')

const revisions = questionRevisions.as('r')

const answers = questionAnswers.as('qa')

export const attemptColumns = {
  ...attempts.pick(
    'id',
    'userId',
    'qualificationPathId',
    'userExamGoalVersion',
    'blueprintId',
    'blueprintVersion',
    'retryOf',
    'startedAt',
    'finishedAt',
    'endReason',
  ),
  durationMinutes: versions.durationMinutes,
}

const attemptRecord = Table.select(attemptColumns)

export const pauseRecord = Table.select(
  mockExamAttemptPauses.pick('attemptId', 'pausedAt', 'endedAt'),
)

const questionRecord = Table.select({
  ...questions.pick('position'),
  section: questions.sectionPosition,
  ...questions.pick('questionId', 'questionRevisionId'),
  body: revisions.body,
  isWithdrawn: Table.expression(
    Schema.Boolean,
  )`COALESCE(${questions.scoredWithdrawn}, ${revisions.withdrawnAt} IS NOT NULL)`,
  ...questions.pick('selectedAnswerId', 'answeredAt', 'isFlagged', 'version'),
  answerId: Table.expression(QuestionAnswerId)`${answers.id}`,
  answerText: answers.text,
})

export const toAttempt = (
  record: typeof attemptRecord.Result.Type,
  pauses: ReadonlyArray<typeof pauseRecord.Result.Type>,
): MockExamAttempt => {
  const fields = {
    id: record.id,
    userId: record.userId,
    pathId: record.qualificationPathId,
    goalVersion: record.userExamGoalVersion,
    blueprintId: record.blueprintId,
    blueprintVersion: record.blueprintVersion,
    retryOf: record.retryOf,
    startedAt: record.startedAt,
    duration: Duration.minutes(record.durationMinutes),
    closedPauses: pauses.flatMap(({ pausedAt, endedAt }) =>
      Option.match(endedAt, { onNone: () => [], onSome: ended => [{ pausedAt, endedAt: ended }] }),
    ),
  }

  const openPause = pauses.find(pause => Option.isNone(pause.endedAt))

  if (openPause !== undefined) {
    return MockExamAttempt.cases.Paused.make({ ...fields, pausedAt: openPause.pausedAt })
  }

  if (Option.isNone(record.finishedAt)) {
    return MockExamAttempt.cases.InProgress.make(fields)
  }

  const endedAt = record.finishedAt.value

  return Option.match(record.endReason, {
    onNone: () => MockExamAttempt.cases.Abandoned.make({ ...fields, abandonedAt: endedAt }),
    onSome: endReason =>
      MockExamAttempt.cases.Finished.make({ ...fields, finishedAt: endedAt, endReason }),
  })
}

export const toQuestions = (
  rows: ReadonlyArray<typeof questionRecord.Result.Type>,
): ReadonlyArray<AttemptQuestion> =>
  Arr.isReadonlyArrayNonEmpty(rows)
    ? Arr.groupWith(rows, (left, right) => left.position === right.position).map(group => {
        const { answerId: _answerId, answerText: _answerText, ...question } = group[0]

        return {
          ...question,
          answers: group.map(row => ({ id: row.answerId, text: row.answerText })),
        }
      })
    : []

export const makeAttemptRecordStatements = (sql: SqlClient.SqlClient) => ({
  findPauses: SqlSchema.findAll({
    Request: Schema.NonEmptyArray(MockExamAttemptId),
    Result: pauseRecord.Result,
    execute: attemptIds => sql`
      SELECT ${pauseRecord.columns}
      FROM ${mockExamAttemptPauses}
      WHERE ${mockExamAttemptPauses.attemptId} IN ${sql.in(attemptIds)}
      ORDER BY ${mockExamAttemptPauses.pausedAt}, ${mockExamAttemptPauses.id}
    `,
  }),
  findQuestions: SqlSchema.findAll({
    Request: Schema.Struct({
      attemptId: MockExamAttemptId,
      positions: Schema.NonEmptyArray(AttemptQuestionPosition),
    }),
    Result: questionRecord.Result,
    execute: ({ attemptId, positions }) => sql`
      SELECT ${questionRecord.columns}
      FROM ${questions}
      JOIN ${revisions} ON ${revisions.id} = ${questions.questionRevisionId}
      JOIN ${options} ON ${options.attemptId} = ${questions.attemptId}
        AND ${options.position} = ${questions.position}
      JOIN ${answers} ON ${answers.id} = ${options.questionAnswerId}
      WHERE ${questions.attemptId} = ${attemptId}
        AND ${questions.position} IN ${sql.in(positions)}
      ORDER BY ${questions.position}, ${options.optionPosition}
    `,
  }),
})
