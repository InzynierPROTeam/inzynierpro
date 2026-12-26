import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import {
  abandonedAttempt,
  AttemptQuestionPosition,
  finishedAttempt,
  inProgressAttempt,
  MockExamAttemptId,
  pausedAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, Duration, Effect, Match, Option, Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { questionAnswers, questionRevisions } from '~backend/database/tables/learning-content.js'
import {
  examBlueprintVersions,
  mockExamAttemptAnswerOptions,
  mockExamAttemptPauses,
  mockExamAttemptQuestions,
  mockExamAttempts,
} from '~backend/database/tables/mock-exams.js'
import * as Table from '~backend/runtime/database/Table.js'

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
    'status',
    'startedAt',
    'finishedAt',
    'endReason',
  ),
  durationMinutes: versions.durationMinutes,
}

const attemptRecord = Table.select(attemptColumns)

const pauseRecord = Table.select(mockExamAttemptPauses.pick('attemptId', 'pausedAt', 'endedAt'))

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

export type PauseRecord = typeof pauseRecord.Result.Type

export const toAttempt = (
  record: typeof attemptRecord.Result.Type,
  pauses: ReadonlyArray<PauseRecord>,
) => {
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

  const openPause = Arr.findFirst(pauses, pause => Option.isNone(pause.endedAt))

  const attempt: Option.Option<MockExamAttempt> = Match.value(record.status).pipe(
    Match.when(inProgressAttempt, () => Option.some(MockExamAttempt.cases.InProgress.make(fields))),
    Match.when(pausedAttempt, () =>
      Option.map(openPause, ({ pausedAt }) =>
        MockExamAttempt.cases.Paused.make({ ...fields, pausedAt }),
      ),
    ),
    Match.when(finishedAttempt, () =>
      Option.map(
        Option.all({ finishedAt: record.finishedAt, endReason: record.endReason }),
        ending => MockExamAttempt.cases.Finished.make({ ...fields, ...ending }),
      ),
    ),
    Match.when(abandonedAttempt, () =>
      Option.map(record.finishedAt, abandonedAt =>
        MockExamAttempt.cases.Abandoned.make({ ...fields, abandonedAt }),
      ),
    ),
    Match.exhaustive,
  )

  return Effect.fromOption(attempt)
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

export const PathAttempts = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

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
