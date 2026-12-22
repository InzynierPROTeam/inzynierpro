import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  oralQuestions,
  oralRevisions,
  pathOralQuestions,
} from '~backend/database/tables/learning-content.js'
import { oralLearningEvents, oralReviewStates } from '~backend/database/tables/oral-study.js'
import { ReviewQueue } from '~backend/modules/learning/domain/ReviewQueueModel.js'

import { reportedInChamber } from './MaterialStatements.js'

const states = oralReviewStates.as('s')

const events = oralLearningEvents.as('e')

const paths = pathOralQuestions.as('pq')

const questions = oralQuestions.as('q')

const revisions = oralRevisions.as('r')

const currentRevisions = oralRevisions.as('cr')

const eventRevisions = oralRevisions.as('er')

const answeredRevisions = oralRevisions.as('ar')

const dueQuestion = Table.select({
  questionId: questions.id,
  oralRevisionId: revisions.id,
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

const recordedEvent = Table.select(oralLearningEvents.pick('id'))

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

export const makeReviewStatements = (sql: SqlClient.SqlClient) => {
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
    findCard: SqlSchema.findOneOption({
      Request: Schema.Struct({ ...PathLearner.fields, questionId: OralQuestionId }),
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
      Request: OralRevisionId,
      Result: currentContent.Result,
      execute: oralRevisionId => sql`
        SELECT ${currentContent.columns}
        FROM ${revisions}
        JOIN ${questions} ON ${questions.id} = ${revisions.questionId}
        JOIN ${currentRevisions} ON ${currentRevisions.id} = ${questions.currentRevisionId}
        WHERE ${revisions.id} = ${oralRevisionId}
        LIMIT 1
      `,
    }),
    findAnsweredContent: SqlSchema.findOne({
      Request: Schema.Struct({
        ...PathLearner.fields,
        oralRevisionId: OralRevisionId,
        day: StudyDayBounds,
      }),
      Result: Schema.Struct({ answered: Schema.Boolean }),
      execute: ({ userId, pathId, oralRevisionId, day }) => sql`
        SELECT EXISTS (
          SELECT 1
          FROM ${answeredRevisions}
          JOIN ${events} ON ${events.userId} = ${userId}
            AND ${events.qualificationPathId} = ${pathId}
            AND ${events.questionId} = ${answeredRevisions.questionId}
            AND ${events.answeredAt} >= ${day.start}
            AND ${events.answeredAt} < ${day.end}
          JOIN ${eventRevisions} ON ${eventRevisions.id} = ${events.oralRevisionId}
            AND ${eventRevisions.substantiveRevisionId} = ${answeredRevisions.substantiveRevisionId}
          WHERE ${answeredRevisions.id} = ${oralRevisionId}
        ) AS answered
      `,
    }),
    addLearningEvent: SqlSchema.findOne({
      Request: oralLearningEvents.insertSchema(
        'userId',
        'qualificationPathId',
        'userExamGoalVersion',
        'questionId',
        'oralRevisionId',
        'mode',
        'selfAssessment',
        'answeredAt',
        'studySessionId',
        'position',
      ),
      Result: recordedEvent.Result,
      execute: values => sql`
        INSERT INTO ${oralLearningEvents} ${sql.insert(values)}
        RETURNING ${recordedEvent.columns}
      `,
    }),
    storeState: SqlSchema.findOne({
      Request: Schema.Struct({
        ...oralReviewStates.insertSchema(
          'userId',
          'qualificationPathId',
          'questionId',
          'learningEventId',
          'quizId',
          'quizPosition',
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
        oralRevisionId: OralRevisionId,
      }),
      Result: Schema.Struct({}),
      execute: state => sql`
        INSERT INTO ${oralReviewStates} (${Table.names(
          oralReviewStates.userId,
          oralReviewStates.qualificationPathId,
          oralReviewStates.questionId,
          oralReviewStates.substantiveRevisionId,
          oralReviewStates.learningEventId,
          oralReviewStates.quizId,
          oralReviewStates.quizPosition,
          oralReviewStates.rulesVersion,
          oralReviewStates.dueAt,
          oralReviewStates.lastReviewAt,
          oralReviewStates.stability,
          oralReviewStates.stabilityFast,
          oralReviewStates.difficulty,
          oralReviewStates.state,
          oralReviewStates.scheduleStatus,
          oralReviewStates.reps,
          oralReviewStates.lapses,
          oralReviewStates.scheduledDays,
          oralReviewStates.learningStep,
        )})
        SELECT ${state.userId}, ${state.qualificationPathId}, ${state.questionId}, ${revisions.substantiveRevisionId}, ${state.learningEventId}, ${state.quizId}, ${state.quizPosition}, ${state.rulesVersion}, ${state.dueAt}, ${state.lastReviewAt}, ${state.stability}, ${state.stabilityFast}, ${state.difficulty}, ${state.state}, ${state.scheduleStatus}, ${state.reps}, ${state.lapses}, ${state.scheduledDays}, ${state.learningStep}
        FROM ${revisions}
        WHERE ${revisions.id} = ${state.oralRevisionId}
          AND ${revisions.questionId} = ${state.questionId}
        ON CONFLICT (${Table.names(
          oralReviewStates.userId,
          oralReviewStates.qualificationPathId,
          oralReviewStates.questionId,
        )}) DO UPDATE
        SET ${Table.assignExcluded(
          oralReviewStates.substantiveRevisionId,
          oralReviewStates.learningEventId,
          oralReviewStates.quizId,
          oralReviewStates.quizPosition,
          oralReviewStates.rulesVersion,
          oralReviewStates.dueAt,
          oralReviewStates.lastReviewAt,
          oralReviewStates.stability,
          oralReviewStates.stabilityFast,
          oralReviewStates.difficulty,
          oralReviewStates.state,
          oralReviewStates.scheduleStatus,
          oralReviewStates.reps,
          oralReviewStates.lapses,
          oralReviewStates.scheduledDays,
          oralReviewStates.learningStep,
        )}
        RETURNING 1
      `,
    }),
    deletePathStates: SqlSchema.void({
      Request: PathLearner,
      execute: ({ userId, pathId }) => sql`
        DELETE FROM ${oralReviewStates}
        WHERE ${oralReviewStates.userId} = ${userId}
          AND ${oralReviewStates.qualificationPathId} = ${pathId}
      `,
    }),
    deletePathLearningEvents: SqlSchema.void({
      Request: PathLearner,
      execute: ({ userId, pathId }) => sql`
        DELETE FROM ${oralLearningEvents}
        WHERE ${oralLearningEvents.userId} = ${userId}
          AND ${oralLearningEvents.qualificationPathId} = ${pathId}
      `,
    }),
  }
}
