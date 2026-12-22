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

const currentContent = Table.select({
  isCurrent: Table.expression(
    Schema.Boolean,
  )`${revisions.substantiveRevisionId} = ${currentRevisions.substantiveRevisionId}`,
})

const recordedEvent = Table.select(writtenLearningEvents.pick('id'))

const storedState = Table.select({})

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
    findCard: SqlSchema.findOneOption({
      Request: Schema.Struct({ ...PathLearner.fields, questionId: WrittenQuestionId }),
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
        LIMIT 1
      `,
    }),
    findCurrentContent: SqlSchema.findOne({
      Request: QuestionRevisionId,
      Result: currentContent.Result,
      execute: questionRevisionId => sql`
        SELECT ${currentContent.columns}
        FROM ${revisions}
        JOIN ${questions} ON ${questions.id} = ${revisions.questionId}
        JOIN ${currentRevisions} ON ${currentRevisions.id} = ${questions.currentRevisionId}
        WHERE ${revisions.id} = ${questionRevisionId}
      `,
    }),
    findAnsweredContent: SqlSchema.findOne({
      Request: Schema.Struct({
        ...PathLearner.fields,
        questionRevisionId: QuestionRevisionId,
        day: StudyDayBounds,
      }),
      Result: Schema.Struct({ answered: Schema.Boolean }),
      execute: ({ userId, pathId, questionRevisionId, day }) => sql`
        SELECT EXISTS (
          SELECT 1
          FROM ${answeredRevisions}
          JOIN ${events} ON ${events.userId} = ${userId}
            AND ${events.qualificationPathId} = ${pathId}
            AND ${events.questionId} = ${answeredRevisions.questionId}
            AND ${events.answeredAt} >= ${day.start}
            AND ${events.answeredAt} < ${day.end}
          JOIN ${eventRevisions} ON ${eventRevisions.id} = ${events.questionRevisionId}
            AND ${eventRevisions.substantiveRevisionId} = ${answeredRevisions.substantiveRevisionId}
          WHERE ${answeredRevisions.id} = ${questionRevisionId}
        ) AS answered
      `,
    }),
    addLearningEvent: SqlSchema.findOne({
      Request: writtenLearningEvents.insertSchema(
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
      Result: recordedEvent.Result,
      execute: values => sql`
        INSERT INTO ${writtenLearningEvents} ${sql.insert(values)}
        RETURNING ${recordedEvent.columns}
      `,
    }),
    storeState: SqlSchema.findOne({
      Request: Schema.Struct({
        ...writtenReviewStates.insertSchema(
          'userId',
          'qualificationPathId',
          'questionId',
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
        ).fields,
        questionRevisionId: QuestionRevisionId,
      }),
      Result: storedState.Result,
      execute: state => sql`
        INSERT INTO ${writtenReviewStates} (${Table.names(
          writtenReviewStates.userId,
          writtenReviewStates.qualificationPathId,
          writtenReviewStates.questionId,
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
        )})
        SELECT ${state.userId}, ${state.qualificationPathId}, ${state.questionId}, ${revisions.substantiveRevisionId}, ${state.learningEventId}, ${state.rulesVersion}, ${state.dueAt}, ${state.lastReviewAt}, ${state.stability}, ${state.stabilityFast}, ${state.difficulty}, ${state.state}, ${state.scheduleStatus}, ${state.reps}, ${state.lapses}, ${state.scheduledDays}, ${state.learningStep}
        FROM ${revisions}
        WHERE ${revisions.id} = ${state.questionRevisionId}
          AND ${revisions.questionId} = ${state.questionId}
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
        RETURNING 1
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
