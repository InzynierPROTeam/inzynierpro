import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { questionRevisions, writtenQuestions } from '~backend/database/tables/learning-content.js'
import {
  writtenAnswerOptionStatistics,
  writtenQuestionStatistics,
  writtenReviewStates,
} from '~backend/database/tables/written-study.js'
import * as Table from '~backend/runtime/database/Table.js'

const states = writtenReviewStates.as('s')

const questions = writtenQuestions.as('q')

const revisions = questionRevisions.as('r')

const reviewCard = Table.select(
  states.pick(
    'dueAt',
    'lastReviewAt',
    'stability',
    'stabilityFast',
    'difficulty',
    'state',
    'scheduleStatus',
    'reps',
    'lapses',
    'scheduledDays',
    'learningStep',
  ),
)

const questionStatistic = Table.select(
  writtenQuestionStatistics.pick('mode', 'assistance', 'studyDay', 'answerCount', 'correctCount'),
)

const answerOptionStatistic = Table.select({
  answerId: writtenAnswerOptionStatistics.questionAnswerId,
  ...writtenAnswerOptionStatistics.pick('mode', 'assistance', 'studyDay', 'selectionCount'),
})

const ReviewStateKey = Schema.Struct({
  userId: UserId,
  pathId: QualificationPathId,
  questionId: WrittenQuestionId,
})

const makeStatements = (sql: SqlClient.SqlClient) => ({
  findReviewCard: SqlSchema.findOneOption({
    Request: ReviewStateKey,
    Result: reviewCard.Result,
    execute: ({ userId, pathId, questionId }) => sql`
      SELECT ${reviewCard.columns}
      FROM ${states}
      JOIN ${questions} ON ${questions.id} = ${states.questionId}
      JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
      WHERE ${states.userId} = ${userId}
        AND ${states.qualificationPathId} = ${pathId}
        AND ${states.questionId} = ${questionId}
        AND ${states.substantiveRevisionId} = ${revisions.substantiveRevisionId}
    `,
  }),
  findQuestionStatistics: SqlSchema.findAll({
    Request: QuestionRevisionId,
    Result: questionStatistic.Result,
    execute: questionRevisionId => sql`
      SELECT ${questionStatistic.columns}
      FROM ${writtenQuestionStatistics}
      WHERE ${writtenQuestionStatistics.questionRevisionId} = ${questionRevisionId}
      ORDER BY ${writtenQuestionStatistics.studyDay}, ${writtenQuestionStatistics.mode},
        ${writtenQuestionStatistics.assistance}
    `,
  }),
  findAnswerOptionStatistics: SqlSchema.findAll({
    Request: QuestionRevisionId,
    Result: answerOptionStatistic.Result,
    execute: questionRevisionId => sql`
      SELECT ${answerOptionStatistic.columns}
      FROM ${writtenAnswerOptionStatistics}
      WHERE ${writtenAnswerOptionStatistics.questionRevisionId} = ${questionRevisionId}
      ORDER BY ${writtenAnswerOptionStatistics.studyDay}, ${writtenAnswerOptionStatistics.mode},
        ${writtenAnswerOptionStatistics.assistance},
        ${writtenAnswerOptionStatistics.questionAnswerId}
    `,
  }),
})

const statements = Effect.map(SqlClient.SqlClient, makeStatements)

export const reviewCardOf = (
  userId: UserId,
  pathId: QualificationPathId,
  questionId: WrittenQuestionId,
) =>
  Effect.flatMap(statements, ({ findReviewCard }) => findReviewCard({ userId, pathId, questionId }))

export const questionStatisticsOf = (revisionId: QuestionRevisionId) =>
  Effect.flatMap(statements, ({ findQuestionStatistics }) => findQuestionStatistics(revisionId))

export const answerOptionStatisticsOf = (revisionId: QuestionRevisionId) =>
  Effect.flatMap(statements, ({ findAnswerOptionStatistics }) =>
    findAnswerOptionStatistics(revisionId),
  )
