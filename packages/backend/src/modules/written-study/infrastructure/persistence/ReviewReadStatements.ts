import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema, type Statement } from 'effect/sql'
import {
  pathQuestions,
  questionAnswers,
  questionRevisions,
  writtenQuestions,
} from '~backend/database/tables/learning-content.js'
import {
  writtenLearningEvents,
  writtenReviewStates,
} from '~backend/database/tables/written-study.js'
import { ReviewQueue } from '~backend/modules/learning/public.js'
import * as Table from '~backend/runtime/database/Table.js'

import { CandidateRow } from './CandidateStatements.js'

const states = writtenReviewStates.as('s')

const events = writtenLearningEvents.as('e')

const paths = pathQuestions.as('pq')

const questions = writtenQuestions.as('q')

const revisions = questionRevisions.as('r')

const currentRevisions = questionRevisions.as('cr')

const eventRevisions = questionRevisions.as('er')

const answers = questionAnswers.as('a')

const dueQuestion = Table.select({
  questionId: questions.id,
  questionRevisionId: revisions.id,
  dueAt: states.dueAt,
})

const revisionContent = Table.select({
  questionRevisionId: revisions.id,
  substantiveRevisionId: Table.expression(QuestionRevisionId)`${revisions.substantiveRevisionId}`,
  currentSubstantiveRevisionId: Table.expression(
    QuestionRevisionId,
  )`${currentRevisions.substantiveRevisionId}`,
})

const storedCard = Table.select(
  states.pick(
    'questionId',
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

const reviewEvent = Table.select({
  ...events.pick('id', 'questionId', 'answeredAt', 'isCorrect', 'assistance'),
  substantiveRevisionId: Table.expression(
    QuestionRevisionId,
  )`${eventRevisions.substantiveRevisionId}`,
})

export const StudyDayBounds = Schema.Struct({ start: DateTimeUtc, end: DateTimeUtc })

export const writtenReviewAvailableAt = (
  sql: SqlClient.SqlClient,
  { start, end }: typeof StudyDayBounds.Encoded,
) => sql`
  CASE
    WHEN EXISTS (
      SELECT 1
      FROM ${events}
      JOIN ${eventRevisions} ON ${eventRevisions.id} = ${events.questionRevisionId}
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
  documentId: Schema.Option(ReferenceDocumentId),
  today: StudyDayBounds,
  at: DateTimeUtc,
})

export const makeReviewReadStatements = (sql: SqlClient.SqlClient) => {
  const reviewStates = (
    { userId, pathId, documentId, today }: typeof ReviewScope.Encoded,
    conditions: ReadonlyArray<Statement.Fragment> = [],
  ) => sql`
    FROM ${states}
    JOIN ${paths} ON ${paths.qualificationPathId} = ${states.qualificationPathId}
      AND ${paths.questionId} = ${states.questionId}
    JOIN ${questions} ON ${questions.id} = ${states.questionId}
    JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
      AND ${revisions.publishedAt} IS NOT NULL
      AND ${revisions.withdrawnAt} IS NULL
      AND ${revisions.substantiveRevisionId} = ${states.substantiveRevisionId}
    CROSS JOIN LATERAL (SELECT ${writtenReviewAvailableAt(sql, today)} AS available_at) v
    WHERE ${sql.and([
      sql`${states.userId} = ${userId}`,
      sql`${states.qualificationPathId} = ${pathId}`,
      ...Option.match(documentId, {
        onNone: () => [],
        onSome: id => [sql`${paths.documentId} = ${id}`],
      }),
      ...conditions,
    ])}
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
      Result: CandidateRow,
      execute: ({ limit, ...scope }) => sql`
        SELECT candidate.question_id, candidate.question_revision_id, ${answers.id} AS answer_id
        FROM (
          SELECT ${dueQuestion.columns}
          ${reviewStates(scope, [sql`v.available_at <= ${scope.at}`])}
          ORDER BY ${states.dueAt}, ${questions.id}
          LIMIT ${limit}
        ) candidate
        JOIN ${answers} ON ${answers.questionRevisionId} = candidate.question_revision_id
        ORDER BY candidate.due_at, candidate.question_id, ${answers.createdAt}, ${answers.id}
      `,
    }),
    findRevisionContents: SqlSchema.findAll({
      Request: Schema.NonEmptyArray(QuestionRevisionId),
      Result: revisionContent.Result,
      execute: questionRevisionIds => sql`
        SELECT ${revisionContent.columns}
        FROM ${revisions}
        JOIN ${questions} ON ${questions.id} = ${revisions.questionId}
        JOIN ${currentRevisions} ON ${currentRevisions.id} = ${questions.currentRevisionId}
        WHERE ${revisions.id} IN ${sql.in(questionRevisionIds)}
      `,
    }),
    findCards: SqlSchema.findAll({
      Request: Schema.Struct({
        ...PathLearner.fields,
        questionIds: Schema.NonEmptyArray(WrittenQuestionId),
      }),
      Result: storedCard.Result,
      execute: ({ userId, pathId, questionIds }) => sql`
        SELECT ${storedCard.columns}
        FROM ${states}
        JOIN ${questions} ON ${questions.id} = ${states.questionId}
        JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
          AND ${revisions.substantiveRevisionId} = ${states.substantiveRevisionId}
        WHERE ${states.userId} = ${userId}
          AND ${states.qualificationPathId} = ${pathId}
          AND ${states.questionId} IN ${sql.in(questionIds)}
      `,
    }),
    findEvents: SqlSchema.findAll({
      Request: Schema.Struct({
        ...PathLearner.fields,
        questionIds: Schema.NonEmptyArray(WrittenQuestionId),
      }),
      Result: reviewEvent.Result,
      execute: ({ userId, pathId, questionIds }) => sql`
        SELECT ${reviewEvent.columns}
        FROM ${events}
        JOIN ${eventRevisions} ON ${eventRevisions.id} = ${events.questionRevisionId}
        WHERE ${events.userId} = ${userId}
          AND ${events.qualificationPathId} = ${pathId}
          AND ${events.questionId} IN ${sql.in(questionIds)}
      `,
    }),
  }
}
