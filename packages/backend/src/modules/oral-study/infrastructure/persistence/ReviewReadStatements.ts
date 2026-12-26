import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { OralSelfAssessment } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  oralQuestions,
  oralRevisions,
  pathOralQuestions,
} from '~backend/database/tables/learning-content.js'
import {
  oralLearningEvents,
  oralReviewStates,
  oralSessionQuizAnswers,
  oralSessionQuizChecks,
  oralStudySessionQuestions,
  oralStudySessions,
} from '~backend/database/tables/oral-study.js'
import { ReviewQueue } from '~backend/modules/learning/public.js'
import * as Table from '~backend/runtime/database/Table.js'

import { reportedInChamber } from './MaterialReadStatements.js'

const states = oralReviewStates.as('s')

const events = oralLearningEvents.as('e')

const paths = pathOralQuestions.as('pq')

const questions = oralQuestions.as('q')

const revisions = oralRevisions.as('r')

const currentRevisions = oralRevisions.as('cr')

const eventRevisions = oralRevisions.as('er')

const quizAnswers = oralSessionQuizAnswers.as('qa')

const quizChecks = oralSessionQuizChecks.as('qc')

const sessionQuestions = oralStudySessionQuestions.as('sq')

const sessions = oralStudySessions.as('ss')

const dueQuestion = Table.select({
  questionId: questions.id,
  oralRevisionId: revisions.id,
})

const revisionContent = Table.select({
  oralRevisionId: revisions.id,
  substantiveRevisionId: Table.expression(OralRevisionId)`${revisions.substantiveRevisionId}`,
  currentSubstantiveRevisionId: Table.expression(
    OralRevisionId,
  )`${currentRevisions.substantiveRevisionId}`,
})

const ReviewEventRow = Schema.Struct({
  questionId: OralQuestionId,
  substantiveRevisionId: OralRevisionId,
  selfAssessment: Schema.NullOr(OralSelfAssessment),
  isCorrect: Schema.NullOr(Schema.Boolean),
  answeredAt: DateTimeUtc,
})

export type ReviewEventRow = typeof ReviewEventRow.Type

export const StudyDayBounds = Schema.Struct({ start: DateTimeUtc, end: DateTimeUtc })

export const oralReviewAvailableAt = (
  sql: SqlClient.SqlClient,
  { start, end }: typeof StudyDayBounds.Encoded,
) => sql`
  CASE
    WHEN EXISTS (
      SELECT 1
      FROM ${events}
      JOIN ${eventRevisions} ON ${eventRevisions.id} = ${events.oralRevisionId}
        AND ${eventRevisions.substantiveRevisionId} = ${states.substantiveRevisionId}
      WHERE ${events.userId} = ${states.userId}
        AND ${events.qualificationPathId} = ${states.qualificationPathId}
        AND ${events.questionId} = ${states.questionId}
        AND ${events.answeredAt} >= ${start}
        AND ${events.answeredAt} < ${end}
    )
    THEN greatest(${states.dueAt}, ${end}::timestamptz)
    ELSE ${states.dueAt}
  END
`

const PathLearner = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

const ReviewScope = Schema.Struct({
  ...PathLearner.fields,
  categoryId: Schema.Option(OralQuestionCategoryId),
  reportedIn: Schema.Option(DistrictChamberId),
  today: StudyDayBounds,
  at: DateTimeUtc,
})

export const makeReviewReadStatements = (sql: SqlClient.SqlClient) => {
  const reviewStates = ({
    userId,
    pathId,
    categoryId,
    reportedIn,
    today,
  }: typeof ReviewScope.Encoded) => sql`
    FROM ${states}
    JOIN ${paths} ON ${paths.questionId} = ${states.questionId}
      AND ${paths.qualificationPathId} = ${states.qualificationPathId}
    JOIN ${questions} ON ${questions.id} = ${states.questionId}
    JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
      AND ${revisions.publishedAt} IS NOT NULL
      AND ${revisions.withdrawnAt} IS NULL
      AND ${revisions.substantiveRevisionId} = ${states.substantiveRevisionId}
    CROSS JOIN LATERAL (SELECT ${oralReviewAvailableAt(sql, today)} AS available_at) v
    WHERE ${states.userId} = ${userId}
      AND ${states.qualificationPathId} = ${pathId}
      AND ${Option.match(categoryId, {
        onNone: () => sql`TRUE`,
        onSome: id => sql`${questions.categoryId} = ${id}`,
      })}
      AND ${reportedInChamber(sql, reportedIn)}
  `

  return {
    findQueue: SqlSchema.findOne({
      Request: ReviewScope,
      Result: ReviewQueue,
      execute: scope => sql`
        SELECT COUNT(*) FILTER (WHERE v.available_at <= ${scope.at})::integer AS due_count,
          MIN(v.available_at) FILTER (WHERE v.available_at > ${scope.at}) AS next_due_at
        ${reviewStates(scope)}
      `,
    }),
    findCandidates: SqlSchema.findAll({
      Request: Schema.Struct({ ...ReviewScope.fields, limit: QuestionCount }),
      Result: dueQuestion.Result,
      execute: ({ limit, ...scope }) => sql`
        SELECT ${dueQuestion.columns}
        ${reviewStates(scope)}
          AND v.available_at <= ${scope.at}
        ORDER BY ${states.dueAt}, ${questions.id}
        LIMIT ${limit}
      `,
    }),
    findRevisionContents: SqlSchema.findAll({
      Request: Schema.NonEmptyArray(OralRevisionId),
      Result: revisionContent.Result,
      execute: oralRevisionIds => sql`
        SELECT ${revisionContent.columns}
        FROM ${revisions}
        JOIN ${questions} ON ${questions.id} = ${revisions.questionId}
        JOIN ${currentRevisions} ON ${currentRevisions.id} = ${questions.currentRevisionId}
        WHERE ${revisions.id} IN ${sql.in(oralRevisionIds)}
      `,
    }),
    findEvents: SqlSchema.findAll({
      Request: Schema.Struct({
        ...PathLearner.fields,
        questionIds: Schema.NonEmptyArray(OralQuestionId),
      }),
      Result: ReviewEventRow,
      execute: ({ userId, pathId, questionIds }) => sql`
        SELECT ${events.questionId} AS question_id,
          ${eventRevisions.substantiveRevisionId} AS substantive_revision_id,
          ${events.selfAssessment} AS self_assessment,
          NULL::boolean AS is_correct,
          ${events.answeredAt} AS answered_at
        FROM ${events}
        JOIN ${eventRevisions} ON ${eventRevisions.id} = ${events.oralRevisionId}
        WHERE ${events.userId} = ${userId}
          AND ${events.qualificationPathId} = ${pathId}
          AND ${events.questionId} IN ${sql.in(questionIds)}
        UNION ALL
        SELECT ${sessionQuestions.questionId},
          ${eventRevisions.substantiveRevisionId},
          NULL,
          ${quizAnswers.isCorrect},
          ${quizAnswers.answeredAt}
        FROM ${sessions}
        JOIN ${sessionQuestions} ON ${sessionQuestions.studySessionId} = ${sessions.id}
        JOIN ${quizChecks} ON ${quizChecks.studySessionId} = ${sessionQuestions.studySessionId}
          AND ${quizChecks.sessionPosition} = ${sessionQuestions.position}
        JOIN ${quizAnswers} ON ${quizAnswers.quizId} = ${quizChecks.quizId}
          AND ${quizAnswers.position} = ${quizChecks.position}
        JOIN ${eventRevisions} ON ${eventRevisions.id} = ${quizChecks.oralRevisionId}
        WHERE ${sessions.userId} = ${userId}
          AND ${sessions.qualificationPathId} = ${pathId}
          AND ${sessionQuestions.questionId} IN ${sql.in(questionIds)}
      `,
    }),
  }
}
