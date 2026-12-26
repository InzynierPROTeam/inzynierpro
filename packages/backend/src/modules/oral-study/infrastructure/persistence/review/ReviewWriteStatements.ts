import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { oralLearningEvents, oralReviewStates } from '~backend/database/tables/oral-study.js'
import * as Table from '~backend/runtime/database/Table.js'

const PathLearner = Schema.Struct({ userId: UserId, pathId: QualificationPathId })

export const makeReviewWriteStatements = (sql: SqlClient.SqlClient) => ({
  addLearningEvent: SqlSchema.void({
    Request: oralLearningEvents.insertSchema(
      'userId',
      'qualificationPathId',
      'userExamGoalVersion',
      'questionId',
      'oralRevisionId',
      'mode',
      'selfAssessment',
      'answeredAt',
      'rulesVersion',
      'studySessionId',
      'position',
    ),
    execute: values => sql`INSERT INTO ${oralLearningEvents} ${sql.insert(values)}`,
  }),
  storeStates: SqlSchema.void({
    Request: Schema.NonEmptyArray(
      oralReviewStates.insertSchema(
        'userId',
        'qualificationPathId',
        'questionId',
        'substantiveRevisionId',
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
        INSERT INTO ${oralReviewStates} ${sql.insert(values)}
        ON CONFLICT (${Table.names(
          oralReviewStates.userId,
          oralReviewStates.qualificationPathId,
          oralReviewStates.questionId,
        )}) DO UPDATE
        SET ${Table.assignExcluded(
          oralReviewStates.substantiveRevisionId,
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
})
