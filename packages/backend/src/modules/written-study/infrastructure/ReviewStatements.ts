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
import * as Table from '~backend/database/Table.js'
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
import { ReviewQueue } from '~backend/modules/learning/domain/ReviewQueueModel.js'

import { CandidateRow } from './MaterialStatements.js'

const states = writtenReviewStates.as('s')

const events = writtenLearningEvents.as('e')

const paths = pathQuestions.as('pq')

const questions = writtenQuestions.as('q')

const revisions = questionRevisions.as('r')

const currentRevisions = questionRevisions.as('cr')

const eventRevisions = questionRevisions.as('er')

const answeredRevisions = questionRevisions.as('ar')

const answers = questionAnswers.as('a')

const dueQuestion = Table.select({
  questionId: questions.id,
  questionRevisionId: revisions.id,
  dueAt: states.dueAt,
})

const questionCard = Table.select(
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

const revisionContent = Table.select({
  questionRevisionId: revisions.id,
  substantiveRevisionId: Table.expression(QuestionRevisionId)`${revisions.substantiveRevisionId}`,
  isCurrent: Table.expression(
    Schema.Boolean,
  )`${revisions.substantiveRevisionId} = ${currentRevisions.substantiveRevisionId}`,
})

const answeredContent = Table.select({ questionRevisionId: answeredRevisions.id })

const recordedEvent = Table.select(writtenLearningEvents.pick('id', 'questionId'))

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

export const makeReviewStatements = (sql: SqlClient.SqlClient) => {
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
    findCards: SqlSchema.findAll({
      Request: Schema.Struct({
        ...PathLearner.fields,
        questionIds: Schema.NonEmptyArray(WrittenQuestionId),
      }),
      Result: questionCard.Result,
      execute: ({ userId, pathId, questionIds }) => sql`
        SELECT ${questionCard.columns}
        FROM ${states}
        JOIN ${questions} ON ${questions.id} = ${states.questionId}
        JOIN ${revisions} ON ${revisions.id} = ${questions.currentRevisionId}
        WHERE ${states.userId} = ${userId}
          AND ${states.qualificationPathId} = ${pathId}
          AND ${states.questionId} IN ${sql.in(questionIds)}
          AND ${states.substantiveRevisionId} = ${revisions.substantiveRevisionId}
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
    findAnsweredContent: SqlSchema.findAll({
      Request: Schema.Struct({
        ...PathLearner.fields,
        questionRevisionIds: Schema.NonEmptyArray(QuestionRevisionId),
        day: StudyDayBounds,
      }),
      Result: answeredContent.Result,
      execute: ({ userId, pathId, questionRevisionIds, day }) => sql`
        SELECT ${answeredContent.columns}
        FROM ${answeredRevisions}
        WHERE ${answeredRevisions.id} IN ${sql.in(questionRevisionIds)}
          AND EXISTS (
            SELECT 1
            FROM ${events}
            JOIN ${eventRevisions} ON ${eventRevisions.id} = ${events.questionRevisionId}
              AND ${eventRevisions.substantiveRevisionId} = ${answeredRevisions.substantiveRevisionId}
            WHERE ${events.userId} = ${userId}
              AND ${events.qualificationPathId} = ${pathId}
              AND ${events.questionId} = ${answeredRevisions.questionId}
              AND ${events.answeredAt} >= ${day.start}
              AND ${events.answeredAt} < ${day.end}
          )
      `,
    }),
    addLearningEvent: SqlSchema.findAll({
      Request: Schema.NonEmptyArray(
        writtenLearningEvents.insertSchema(
          'userId',
          'qualificationPathId',
          'userExamGoalVersion',
          'questionId',
          'questionRevisionId',
          'mode',
          'isCorrect',
          'assistance',
          'answeredAt',
          'studySessionId',
          'position',
          'mockExamAttemptId',
          'attemptPosition',
        ),
      ),
      Result: recordedEvent.Result,
      execute: values => sql`
        INSERT INTO ${writtenLearningEvents} ${sql.insert(values)}
        RETURNING ${recordedEvent.columns}
      `,
    }),
    storeStates: SqlSchema.void({
      Request: Schema.NonEmptyArray(
        writtenReviewStates.insertSchema(
          'userId',
          'qualificationPathId',
          'questionId',
          'substantiveRevisionId',
          'learningEventId',
          'rulesVersion',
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
      ),
      execute: values => sql`
        INSERT INTO ${writtenReviewStates} ${sql.insert(values)}
        ON CONFLICT (${Table.names(
          writtenReviewStates.userId,
          writtenReviewStates.qualificationPathId,
          writtenReviewStates.questionId,
        )}) DO UPDATE
        SET ${Table.assignExcluded(
          writtenReviewStates.substantiveRevisionId,
          writtenReviewStates.learningEventId,
          writtenReviewStates.rulesVersion,
          writtenReviewStates.dueAt,
          writtenReviewStates.lastReviewAt,
          writtenReviewStates.stability,
          writtenReviewStates.stabilityFast,
          writtenReviewStates.difficulty,
          writtenReviewStates.state,
          writtenReviewStates.scheduleStatus,
          writtenReviewStates.reps,
          writtenReviewStates.lapses,
          writtenReviewStates.scheduledDays,
          writtenReviewStates.learningStep,
        )}
      `,
    }),
    deletePathStates: SqlSchema.void({
      Request: PathLearner,
      execute: ({ userId, pathId }) => sql`
        DELETE FROM ${writtenReviewStates}
        WHERE ${writtenReviewStates.userId} = ${userId}
          AND ${writtenReviewStates.qualificationPathId} = ${pathId}
      `,
    }),
    deletePathLearningEvents: SqlSchema.void({
      Request: PathLearner,
      execute: ({ userId, pathId }) => sql`
        DELETE FROM ${writtenLearningEvents}
        WHERE ${writtenLearningEvents.userId} = ${userId}
          AND ${writtenLearningEvents.qualificationPathId} = ${pathId}
      `,
    }),
  }
}
