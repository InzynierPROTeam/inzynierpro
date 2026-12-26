import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  pathQuestions,
  questionAnswers,
  questionRevisions,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import {
  writtenFavoriteQuestions,
  writtenLearningEvents,
  writtenQuestionNotes,
  writtenReviewStates,
} from '~backend/database/tables/written-study.js'
import * as Table from '~backend/runtime/database/Table.js'

import { StudyDayBounds, writtenReviewAvailableAt } from '../ReviewReadStatements.js'

const paths = pathQuestions.as('pq')

const questions = writtenQuestions.as('q')

const revisions = questionRevisions.as('r')

const noteRevisions = questionRevisions.as('nr')

const eventRevisions = questionRevisions.as('er')

const events = writtenLearningEvents.as('e')

const states = writtenReviewStates.as('s')

const notes = writtenQuestionNotes.as('n')

const favorites = writtenFavoriteQuestions.as('f')

const detailedQuestion = Table.select({
  questionId: questions.id,
  questionRevisionId: revisions.id,
  ...revisions.pick('body', 'explanation'),
})

const learningHistory = Table.select({
  answerCount: Table.expression(QuestionCount)`history.answer_count`,
  correctCount: Table.expression(QuestionCount)`history.correct_count`,
  hasEarlierAttempts: Table.expression(Schema.Boolean)`history.has_earlier_attempts`,
  lastAnsweredAt: Table.expression(Schema.NullOr(DateTimeUtc))`latest.answered_at`,
  lastAnswerCorrect: Table.expression(Schema.NullOr(Schema.Boolean))`latest.last_answer_correct`,
  lastAnswerAssisted: Table.expression(Schema.NullOr(Schema.Boolean))`latest.last_answer_assisted`,
})

const detailedNote = Table.select({
  noteText: Table.nullable(notes.body),
  noteUpdatedAt: Table.nullable(notes.updatedAt),
  noteRefersToEarlierWording: Table.expression(Schema.NullOr(Schema.Boolean))`CASE
    WHEN ${notes.userId} IS NOT NULL
    THEN COALESCE(${noteRevisions.substantiveRevisionId} <> ${revisions.substantiveRevisionId}, false)
  END`,
})

const QuestionDetailsRow = Schema.Struct({
  ...detailedQuestion.Result.fields,
  isFavorite: Schema.Boolean,
  ...learningHistory.Result.fields,
  reviewAvailableAt: Schema.NullOr(DateTimeUtc),
  ...detailedNote.Result.fields,
})

export type QuestionDetailsRow = typeof QuestionDetailsRow.Type

export const answerOption = Table.select(questionAnswers.pick('id', 'text', 'isCorrect'))

export const makeQuestionDetailsStatements = (sql: SqlClient.SqlClient) => ({
  findDetails: SqlSchema.findOneOption({
    Request: Schema.Struct({
      userId: UserId,
      pathId: QualificationPathId,
      questionId: WrittenQuestionId,
      today: StudyDayBounds,
    }),
    Result: QuestionDetailsRow,
    execute: ({ userId, pathId, questionId, today }) => sql`
      SELECT ${detailedQuestion.columns},
        EXISTS (
          SELECT 1
          FROM ${favorites}
          WHERE ${favorites.userId} = ${userId}
            AND ${favorites.questionId} = ${questions.id}
        ) AS is_favorite,
        ${learningHistory.columns},
        ${writtenReviewAvailableAt(sql, today)} AS review_available_at,
        ${detailedNote.columns}
      FROM ${paths}
      JOIN ${questions} ON ${questions.id} = ${paths.questionId}
      JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
        AND ${revisions.publishedAt} IS NOT NULL
        AND ${revisions.withdrawnAt} IS NULL
      LEFT JOIN ${notes} ON ${notes.userId} = ${userId}
        AND ${notes.questionId} = ${questions.id}
      LEFT JOIN ${noteRevisions} ON ${noteRevisions.id} = ${notes.questionRevisionId}
      LEFT JOIN ${states} ON ${states.userId} = ${userId}
        AND ${states.qualificationPathId} = ${pathId}
        AND ${states.questionId} = ${questions.id}
        AND ${states.substantiveRevisionId} = ${revisions.substantiveRevisionId}
      CROSS JOIN LATERAL (
        SELECT COUNT(*) FILTER (WHERE ${eventRevisions.substantiveRevisionId} = ${revisions.substantiveRevisionId})::integer AS answer_count,
          COUNT(*) FILTER (WHERE ${eventRevisions.substantiveRevisionId} = ${revisions.substantiveRevisionId} AND ${events.isCorrect})::integer AS correct_count,
          COALESCE(bool_or(${eventRevisions.substantiveRevisionId} <> ${revisions.substantiveRevisionId}), false) AS has_earlier_attempts
        FROM ${events}
        JOIN ${eventRevisions} ON ${eventRevisions.id} = ${events.questionRevisionId}
        WHERE ${events.userId} = ${userId}
          AND ${events.qualificationPathId} = ${pathId}
          AND ${events.questionId} = ${questions.id}
      ) history
      LEFT JOIN LATERAL (
        SELECT ${events.answeredAt}, ${events.isCorrect} AS last_answer_correct, ${events.assistance} <> 'none' AS last_answer_assisted
        FROM ${events}
        JOIN ${eventRevisions} ON ${eventRevisions.id} = ${events.questionRevisionId}
          AND ${eventRevisions.substantiveRevisionId} = ${revisions.substantiveRevisionId}
        WHERE ${events.userId} = ${userId}
          AND ${events.qualificationPathId} = ${pathId}
          AND ${events.questionId} = ${questions.id}
        ORDER BY ${events.answeredAt} DESC, ${events.id} DESC
        LIMIT 1
      ) latest ON true
      WHERE ${paths.qualificationPathId} = ${pathId}
        AND ${paths.questionId} = ${questionId}
      LIMIT 1
    `,
  }),
  findAnswers: SqlSchema.findAll({
    Request: QuestionRevisionId,
    Result: answerOption.Result,
    execute: questionRevisionId => sql`
      SELECT ${answerOption.columns}
      FROM ${questionAnswers}
      WHERE ${questionAnswers.questionRevisionId} = ${questionRevisionId}
      ORDER BY ${questionAnswers.createdAt}, ${questionAnswers.id}
    `,
  }),
})
