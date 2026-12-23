import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  writtenLearningEvents,
  writtenReviewStates,
} from '~backend/database/tables/written-study.js'

const recordedEvent = Table.select(writtenLearningEvents.pick('id', 'questionId'))

const PathLearner = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

export const makeReviewWriteStatements = (sql: SqlClient.SqlClient) => ({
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
})
